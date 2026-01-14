import { GoogleGenAI, Type } from "@google/genai";
import { 
  TaskType, 
  GovernanceState, 
  Message, 
  RouterOutput, 
  RiskLevel, 
  NeededMode,
  EditIntent,
  ImageModel
} from '../types';
import { ASC_OS_CONSTITUTION, ROUTER_PROMPT, IMAGE_GOVERNOR_PROMPT } from '../constants';

// Initialize Gemini Client
// We create a new instance per call to ensure latest API key if needed, 
// though typically strict adherence to env var is fine.
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Layer B: Router ---
export const routeRequest = async (prompt: string, hasImageAttachment: boolean): Promise<RouterOutput> => {
  const ai = getAI();
  
  // Use Flash Lite for fast routing
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-lite',
    contents: `${ROUTER_PROMPT}\n\nUser Request: ${prompt}\nHas Image Attachment: ${hasImageAttachment}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          taskType: { type: Type.STRING },
          riskLevel: { type: Type.STRING },
          neededMode: { type: Type.STRING },
          thinkingRequired: { type: Type.BOOLEAN },
          isSearchNeeded: { type: Type.BOOLEAN },
        },
      }
    }
  });

  try {
    const text = response.text || "{}";
    const data = JSON.parse(text);
    return {
      taskType: data.taskType || (hasImageAttachment ? TaskType.IMAGE_EDIT : TaskType.TEXT),
      riskLevel: data.riskLevel || RiskLevel.LOW,
      neededMode: data.neededMode || NeededMode.ANALYST,
      thinkingRequired: data.thinkingRequired || false,
      isSearchNeeded: data.isSearchNeeded || false
    } as RouterOutput;
  } catch (e) {
    console.error("Routing failed, defaulting.", e);
    return {
      taskType: hasImageAttachment ? TaskType.IMAGE_EDIT : TaskType.TEXT,
      riskLevel: RiskLevel.LOW,
      neededMode: NeededMode.ANALYST,
      thinkingRequired: false,
      isSearchNeeded: false
    };
  }
};

// --- Layer C & E: Execution & Verification ---

const compileImageEditPrompt = (prompt: string, gov: GovernanceState) => {
  const variationMap = {
    LOW: "Strict prompt, low stochasticity.",
    MED: "Small variation allowed, imperfections on.",
    HIGH: "Style exploration allowed but still geometry locked."
  };

  let specializedInstructions = "";

  if (gov.editIntent === EditIntent.SMART_MANIPULATION) {
    specializedInstructions = `
*** PRO-MODE ACTIVATED: SMART INTERPRETATION ***
You are acting as a Senior Image Retoucher.
The user's instruction may be sparse (e.g. "sunglasses", "remove bag", "winter").
- INTERPRETATION: Aggressively infer the user's goal. If they say "suit", dress the subject in a suit that matches the lighting.
- COHERENCE: Ensure 100% lighting match, shadow reconstruction, and noise matching.
- BLENDING: No hard edges. Inpainting must be invisible.
- IF OBJECT REMOVAL: Reconstruct the background based on surrounding textures.
    `.trim();
  }

  return `
${IMAGE_GOVERNOR_PROMPT}

TASK: Edit the provided image.
INTENT: ${gov.editIntent || 'GENERAL'}

${specializedInstructions}

HARD LOCKS:
- Geometry: ${gov.locks.geometry ? 'LOCKED' : 'UNLOCKED'}
- Camera/Perspective: ${gov.locks.camera ? 'LOCKED' : 'UNLOCKED'}
- Context/Composition: ${gov.locks.context ? 'LOCKED' : 'UNLOCKED'}
- Lighting: ${gov.locks.lighting ? 'PRESERVE' : 'CHANGE ALLOWED'}
- Aspect Ratio: ${gov.locks.aspectRatio ? 'LOCKED' : 'CHANGE ALLOWED'}

QUALITY INSTRUCTIONS:
- Add 5–10% subtle real-world imperfections (only on edited surfaces).
- ${variationMap[gov.variation]}

USER REQUEST: ${prompt}
  `.trim();
};

const compileImageGenPrompt = (prompt: string, gov: GovernanceState) => {
   return `
${IMAGE_GOVERNOR_PROMPT}

TASK: Generate a new image.
ASPECT RATIO: ${gov.selectedAspectRatio}

HARD CONSTRAINTS:
- Maintain physical plausibility.
- No text/logos unless specified.

USER REQUEST: ${prompt}
   `.trim();
};

export const executeTask = async (
  prompt: string,
  router: RouterOutput,
  gov: GovernanceState,
  imageAttachment?: File,
  originalImageUrl?: string
): Promise<Message> => {
  const ai = getAI();
  const msgId = crypto.randomUUID();

  try {
    // --- 1. Text / Analysis Task ---
    if (router.taskType === TaskType.TEXT) {
      const modelName = router.thinkingRequired 
        ? 'gemini-3-pro-preview' 
        : (router.isSearchNeeded ? 'gemini-3-flash-preview' : 'gemini-3-flash-preview'); 

      const tools = [];
      if (router.isSearchNeeded) {
        tools.push({ googleSearch: {} });
      }

      const config: any = {
        systemInstruction: ASC_OS_CONSTITUTION,
        tools: tools.length > 0 ? tools : undefined
      };

      if (router.thinkingRequired && modelName.includes('gemini-3-pro')) {
        config.thinkingConfig = { thinkingBudget: 16000 }; 
      }

      const userContent = `MODE: ${router.neededMode}\n\n${prompt}`;
      const contents: any[] = [{ role: 'user', parts: [{ text: userContent }] }];

      // Capture logic trace
      const executionLog = {
        routerOutput: router,
        compiledPrompt: `[SYSTEM INSTRUCTION]\n${ASC_OS_CONSTITUTION}\n\n[USER PROMPT]\n${userContent}`
      };

      // If text task has image attachment (Vision Analysis)
      if (imageAttachment) {
        // For vision analysis, we prefer Pro model
        const visionModel = 'gemini-3-pro-preview'; 
        const base64Data = await fileToGenerativePart(imageAttachment);
        contents[0].parts.unshift({ inlineData: base64Data });
        
        const result = await ai.models.generateContent({
          model: visionModel,
          contents: contents[0].parts, // Flattened for simple generation
          config: { systemInstruction: ASC_OS_CONSTITUTION }
        });
        
        return {
          id: msgId,
          role: 'model',
          content: result.text || "I analyzed the image but could not generate a response.",
          type: TaskType.TEXT,
          metadata: {
             risk: router.riskLevel,
             mode: router.neededMode,
             executionLog
          }
        };
      }

      const result = await ai.models.generateContent({
        model: modelName,
        contents: contents[0].parts, // Pass text directly
        config
      });

      return {
        id: msgId,
        role: 'model',
        content: result.text || "No response generated.",
        type: TaskType.TEXT,
        metadata: {
          risk: router.riskLevel,
          mode: router.neededMode,
          usedSearch: router.isSearchNeeded,
          thinking: router.thinkingRequired,
          groundingMetadata: result.candidates?.[0]?.groundingMetadata,
          executionLog
        }
      };
    }

    // --- 2. Image Editing Task ---
    if (router.taskType === TaskType.IMAGE_EDIT && imageAttachment) {
      const compiledPrompt = compileImageEditPrompt(prompt, gov);
      const base64Data = await fileToGenerativePart(imageAttachment);

      // Use selected model, default to 3-pro if unspecified
      const modelToUse = gov.selectedModel || ImageModel.GEMINI_3_PRO;

      // Construct Image Config
      const imageConfig: any = {};
      // 3-Pro supports Image Size, Flash does not.
      if (modelToUse === ImageModel.GEMINI_3_PRO) {
          imageConfig.imageSize = gov.selectedImageSize;
      }

      const result = await ai.models.generateContent({
        model: modelToUse,
        contents: {
          parts: [
            { inlineData: base64Data },
            { text: compiledPrompt }
          ]
        },
        config: {
          imageConfig: Object.keys(imageConfig).length > 0 ? imageConfig : undefined
        }
      });

      // Extract image
      let imageUrl = "";
      let textContent = "";

      if (result.candidates && result.candidates[0].content.parts) {
        for (const part of result.candidates[0].content.parts) {
          if (part.inlineData) {
            imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          } else if (part.text) {
            textContent += part.text;
          }
        }
      }

      return {
        id: msgId,
        role: 'model',
        content: textContent || "Edit complete.",
        imageUrl: imageUrl,
        originalImageUrl: originalImageUrl, // Pass back original for comparison
        type: TaskType.IMAGE_EDIT,
        metadata: {
          intent: gov.editIntent || EditIntent.FIX_ARTIFACTS,
          risk: router.riskLevel,
          modelUsed: modelToUse,
          executionLog: {
            routerOutput: router,
            compiledPrompt: compiledPrompt
          }
        }
      };
    }

    // --- 3. Image Generation Task ---
    if (router.taskType === TaskType.IMAGE_GENERATION || (router.taskType === TaskType.IMAGE_EDIT && !imageAttachment)) {
      const compiledPrompt = compileImageGenPrompt(prompt, gov);
      
      const modelToUse = gov.selectedModel || ImageModel.GEMINI_3_PRO;

      // Construct Image Config
      const imageConfig: any = {
        aspectRatio: gov.selectedAspectRatio,
      };
      
      // 3-Pro supports Image Size, Flash does not.
      if (modelToUse === ImageModel.GEMINI_3_PRO) {
          imageConfig.imageSize = gov.selectedImageSize;
      }

      const result = await ai.models.generateContent({
        model: modelToUse,
        contents: {
          parts: [{ text: compiledPrompt }]
        },
        config: {
          imageConfig: imageConfig
        }
      });

      let imageUrl = "";
       if (result.candidates && result.candidates[0].content.parts) {
        for (const part of result.candidates[0].content.parts) {
          if (part.inlineData) {
             imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
          }
        }
      }

      return {
        id: msgId,
        role: 'model',
        content: imageUrl ? "Image generated successfully." : "Failed to generate image.",
        imageUrl: imageUrl,
        type: TaskType.IMAGE_GENERATION,
        metadata: {
           risk: router.riskLevel,
           modelUsed: modelToUse,
           executionLog: {
             routerOutput: router,
             compiledPrompt: compiledPrompt
           }
        }
      };
    }

    return {
       id: msgId,
       role: 'model',
       content: "Unable to process request with current configuration.",
       type: TaskType.MIXED
    };

  } catch (error: any) {
    console.error("Execution Error:", error);
    return {
      id: msgId,
      role: 'model',
      content: `System Error: ${error.message || "Unknown error occurred"}`,
      type: TaskType.TEXT
    };
  }
};


// Helper to convert File to Base64 part
async function fileToGenerativePart(file: File): Promise<{ mimeType: string; data: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        mimeType: file.type,
        data: base64String,
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

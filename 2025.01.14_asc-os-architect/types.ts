export enum TaskType {
  TEXT = 'TEXT',
  IMAGE_GENERATION = 'IMAGE_GENERATION',
  IMAGE_EDIT = 'IMAGE_EDIT',
  MIXED = 'MIXED'
}

export enum RiskLevel {
  LOW = 'LOW',
  MED = 'MED',
  HIGH = 'HIGH'
}

export enum NeededMode {
  STRICT_FACTS = 'STRICT_FACTS',
  ANALYST = 'ANALYST',
  EXECUTE = 'EXECUTE',
  CREATIVE = 'CREATIVE',
  CRITIC = 'CRITIC',
  TEACH = 'TEACH',
  BRIEF = 'BRIEF'
}

export enum EditIntent {
  SMART_MANIPULATION = 'SMART_MANIPULATION',
  STYLE_TRANSFER = 'STYLE_TRANSFER',
  MATERIAL_SWAP = 'MATERIAL_SWAP',
  OBJECT_ADD = 'OBJECT_ADD',
  OBJECT_REMOVE = 'OBJECT_REMOVE',
  RELIGHT = 'RELIGHT',
  UPSCALE = 'UPSCALE',
  COMPOSITE = 'COMPOSITE',
  FIX_ARTIFACTS = 'FIX_ARTIFACTS'
}

export enum AspectRatio {
  SQUARE = '1:1',
  PORTRAIT_3_4 = '3:4',
  LANDSCAPE_4_3 = '4:3',
  PORTRAIT_9_16 = '9:16',
  LANDSCAPE_16_9 = '16:9',
  WIDE_21_9 = '21:9',
  STANDARD_3_2 = '3:2',
  STANDARD_2_3 = '2:3'
}

export enum ImageSize {
  K1 = '1K',
  K2 = '2K',
  K4 = '4K'
}

export enum ImageModel {
  GEMINI_3_PRO = 'gemini-3-pro-image-preview',
  GEMINI_2_5_FLASH = 'gemini-2.5-flash-image'
}

export interface GovernanceLocks {
  geometry: boolean;
  camera: boolean;
  context: boolean;
  lighting: boolean;
  aspectRatio: boolean;
}

export interface GovernanceState {
  locks: GovernanceLocks;
  variation: 'LOW' | 'MED' | 'HIGH';
  editIntent: EditIntent | null;
  selectedAspectRatio: AspectRatio;
  selectedImageSize: ImageSize;
  selectedModel: ImageModel;
}

export interface RouterOutput {
  taskType: TaskType;
  riskLevel: RiskLevel;
  neededMode: NeededMode;
  thinkingRequired: boolean;
  isSearchNeeded: boolean;
}

export interface ExecutionLog {
  routerOutput: RouterOutput;
  compiledPrompt: string; // The exact prompt sent to the model
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  type?: TaskType;
  imageUrl?: string;
  originalImageUrl?: string;
  metadata?: {
    risk?: RiskLevel;
    mode?: NeededMode;
    intent?: EditIntent;
    latency?: number;
    usedSearch?: boolean;
    groundingMetadata?: any;
    thinking?: boolean;
    modelUsed?: string;
    executionLog?: ExecutionLog;
  };
}

import React from 'react';
import { GovernanceState, EditIntent, AspectRatio, ImageSize, ImageModel } from '../types';

interface ControlPanelProps {
  state: GovernanceState;
  onChange: (newState: GovernanceState) => void;
  isProcessing: boolean;
}

// Helper for consistent tip styling
const InfoTip = ({ children }: { children?: React.ReactNode }) => (
  <p className="text-[10px] text-zinc-500 mt-1.5 leading-relaxed border-l-2 border-zinc-800 pl-2">
    {children}
  </p>
);

const ControlPanel: React.FC<ControlPanelProps> = ({ state, onChange, isProcessing }) => {
  
  const toggleLock = (key: keyof typeof state.locks) => {
    onChange({
      ...state,
      locks: { ...state.locks, [key]: !state.locks[key] }
    });
  };

  const handleIntentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...state, editIntent: e.target.value as EditIntent });
  };

  const handleVariationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    const map = ['LOW', 'MED', 'HIGH'] as const;
    onChange({ ...state, variation: map[val] });
  };

   const handleAspectRatioChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...state, selectedAspectRatio: e.target.value as AspectRatio });
  };
  
  const handleImageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...state, selectedImageSize: e.target.value as ImageSize });
  };

  const handleModelChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onChange({ ...state, selectedModel: e.target.value as ImageModel });
  };

  const variationIndex = state.variation === 'LOW' ? 0 : state.variation === 'MED' ? 1 : 2;

  return (
    <div className="bg-zinc-900 border-r border-zinc-800 w-80 flex-shrink-0 flex flex-col h-full overflow-y-auto p-4 space-y-8">
      
      <div>
        <h2 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Image Governor</h2>
        
        {/* Locks */}
        <div className="space-y-3">
          <div className="flex justify-between items-baseline">
             <p className="text-xs text-zinc-500 font-medium mb-2">HARD LOCKS</p>
          </div>
          
          {Object.entries(state.locks).map(([key, locked]) => (
            <label key={key} className="flex items-center justify-between group cursor-pointer">
              <span className="text-sm text-zinc-300 capitalize group-hover:text-white transition-colors">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </span>
              <div 
                onClick={() => !isProcessing && toggleLock(key as any)}
                className={`w-10 h-5 rounded-full relative transition-colors duration-200 ${locked ? 'bg-emerald-500/20' : 'bg-zinc-700'}`}
              >
                <div className={`absolute top-1 w-3 h-3 rounded-full transition-all duration-200 ${locked ? 'left-6 bg-emerald-400' : 'left-1 bg-zinc-400'}`} />
              </div>
            </label>
          ))}
          <InfoTip>
            <strong>Checked = Frozen.</strong> The AI cannot change these aspects. Uncheck "Lighting" if you want to change the time of day.
          </InfoTip>
        </div>
      </div>

      {/* Variation Slider */}
      <div>
         <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-zinc-500 font-medium">VARIATION / CREATIVITY</span>
            <span className="text-xs text-emerald-400 font-mono">{state.variation}</span>
         </div>
         <input 
           type="range" 
           min="0" 
           max="2" 
           step="1"
           value={variationIndex}
           onChange={handleVariationChange}
           disabled={isProcessing}
           className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
         />
         <div className="mt-2">
           <InfoTip>
             {state.variation === 'LOW' && <strong>Strict Mode:</strong> "Clean, smooth, and predictable. Matches Google AI Studio's default style."}
             {state.variation === 'MED' && <strong>Balanced:</strong> "Adds subtle textures and realistic imperfections (5-10%)."}
             {state.variation === 'HIGH' && <strong>Creative:</strong> "Allows more artistic freedom and grit. Good for ideation."}
           </InfoTip>
         </div>
      </div>

      {/* Model Selection */}
      <div>
        <label className="text-xs text-zinc-500 font-medium mb-2 block">GENERATION MODEL</label>
        <select 
          value={state.selectedModel} 
          onChange={handleModelChange}
          disabled={isProcessing}
          className="w-full bg-zinc-800 text-zinc-200 text-sm rounded px-3 py-2 border border-zinc-700 focus:border-emerald-500 focus:outline-none"
        >
          <option value={ImageModel.GEMINI_3_PRO}>Gemini 3 Pro Image (Quality)</option>
          <option value={ImageModel.GEMINI_2_5_FLASH}>Gemini 2.5 Flash Image (Fast)</option>
        </select>
        <InfoTip>
           Use <strong>Pro</strong> for 4K resolution and complex prompts. Use <strong>Flash</strong> for rapid prototypes.
        </InfoTip>
      </div>

      {/* Intent Dropdown */}
      <div>
        <label className="text-xs text-zinc-500 font-medium mb-2 block">EDIT INTENT</label>
        <select 
          value={state.editIntent || ''} 
          onChange={handleIntentChange}
          disabled={isProcessing}
          className="w-full bg-zinc-800 text-zinc-200 text-sm rounded px-3 py-2 border border-zinc-700 focus:border-emerald-500 focus:outline-none"
        >
          <option value="" disabled>Select Intent</option>
          {Object.values(EditIntent).map(intent => (
            <option key={intent} value={intent}>
              {intent === EditIntent.SMART_MANIPULATION ? 'Smart Manipulation (Auto)' : intent.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <InfoTip>
           Helps the AI understand <em>why</em> you are editing. Use <strong>SMART MANIPULATION</strong> for expert "auto" edits with sparse prompts.
        </InfoTip>
      </div>

      {/* Aspect Ratio */}
      <div>
        <label className="text-xs text-zinc-500 font-medium mb-2 block">ASPECT RATIO</label>
        <select 
          value={state.selectedAspectRatio} 
          onChange={handleAspectRatioChange}
          disabled={isProcessing}
          className="w-full bg-zinc-800 text-zinc-200 text-sm rounded px-3 py-2 border border-zinc-700 focus:border-emerald-500 focus:outline-none"
        >
          {Object.entries(AspectRatio).map(([key, value]) => (
            <option key={key} value={value}>{key.replace(/_/g, ' ')} ({value})</option>
          ))}
        </select>
      </div>

       {/* Image Size */}
       <div>
        <label className="text-xs text-zinc-500 font-medium mb-2 block">IMAGE SIZE (Pro Only)</label>
        <select 
          value={state.selectedImageSize} 
          onChange={handleImageSizeChange}
          disabled={isProcessing || state.selectedModel !== ImageModel.GEMINI_3_PRO}
          className={`w-full bg-zinc-800 text-zinc-200 text-sm rounded px-3 py-2 border border-zinc-700 focus:border-emerald-500 focus:outline-none ${state.selectedModel !== ImageModel.GEMINI_3_PRO ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {Object.entries(ImageSize).map(([key, value]) => (
            <option key={key} value={value}>{value}</option>
          ))}
        </select>
        <InfoTip>
           <strong>4K</strong> offers maximum crispness but generates slower. <strong>1K</strong> is standard.
        </InfoTip>
      </div>

      <div className="pt-8 mt-auto border-t border-zinc-800">
         <div className="flex items-center space-x-2 text-zinc-600">
           <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
           <span className="text-xs uppercase font-bold tracking-widest">System Operational</span>
         </div>
         <p className="text-[10px] text-zinc-600 mt-1">ASC-OS v1.1 • Governance Active</p>
      </div>

    </div>
  );
};

export default ControlPanel;
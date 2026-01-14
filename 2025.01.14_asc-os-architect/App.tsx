import React, { useState, useRef, useEffect } from 'react';
import { GovernanceState, EditIntent, Message, AspectRatio, ImageSize, ImageModel, RiskLevel } from './types';
import ControlPanel from './components/ControlPanel';
import MessageBubble from './components/MessageBubble';
import { routeRequest, executeTask } from './services/geminiService';

const App: React.FC = () => {
  // --- State ---
  const [govState, setGovState] = useState<GovernanceState>({
    locks: {
      geometry: true,
      camera: true,
      context: true,
      lighting: true,
      aspectRatio: true
    },
    variation: 'LOW',
    editIntent: EditIntent.SMART_MANIPULATION,
    selectedAspectRatio: AspectRatio.SQUARE,
    selectedImageSize: ImageSize.K1,
    selectedModel: ImageModel.GEMINI_3_PRO
  });

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      content: "ASC-OS online.\n\nI am governed by strict priority rules: Safety → Truthfulness → Constraints. \n\nI can analyze text, generate images, edit images, and verify facts (Search). How can I assist?",
      metadata: { risk: RiskLevel.LOW }
    }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Effects ---
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusText]);

  // --- Handlers ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      const objectUrl = URL.createObjectURL(selectedFile);
      setFilePreview(objectUrl);
    }
  };

  const handleClearFile = () => {
     setFile(null);
     setFilePreview(null);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!input.trim() && !file) || isProcessing) return;

    const userMsgId = crypto.randomUUID();
    // Capture filePreview before clearing it, to pass as 'original' for comparison
    const currentFilePreview = filePreview;
    
    const newUserMsg: Message = {
      id: userMsgId,
      role: 'user',
      content: input,
      imageUrl: currentFilePreview || undefined
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    const currentFile = file; // capture for closure
    setFile(null);
    setFilePreview(null);
    
    setIsProcessing(true);

    try {
      // 1. Layer B: Route
      setStatusText('Layer B: Routing Request...');
      const routingPlan = await routeRequest(newUserMsg.content, !!currentFile);
      
      setStatusText(`Layer B: Route Selected [${routingPlan.taskType}]...`);
      await new Promise(r => setTimeout(r, 600)); // UX delay to show "thinking"

      // 2. Layer C/D/E: Compile, Execute, Verify
      if (routingPlan.thinkingRequired) {
         setStatusText('Layer C: Engaging Deep Thinking (Pro Model)...');
      } else {
         setStatusText('Layer C: Compiling Tool Contracts...');
      }
      
      // Pass currentFilePreview to executeTask to enable before/after comparison on result
      const resultMsg = await executeTask(
        newUserMsg.content, 
        routingPlan, 
        govState, 
        currentFile || undefined, 
        currentFilePreview || undefined
      );
      
      setMessages(prev => [...prev, resultMsg]);
    } catch (error) {
       console.error(error);
       setMessages(prev => [...prev, {
         id: crypto.randomUUID(),
         role: 'model',
         content: "An unexpected error occurred during the governance loop.",
         metadata: { risk: RiskLevel.HIGH }
       }]);
    } finally {
      setIsProcessing(false);
      setStatusText('');
    }
  };

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-200 overflow-hidden font-sans">
      
      {/* Sidebar Controls */}
      <ControlPanel 
        state={govState} 
        onChange={setGovState} 
        isProcessing={isProcessing} 
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative">
        
        {/* Header */}
        <header className="h-16 border-b border-zinc-800 flex items-center px-8 justify-between bg-zinc-950/80 backdrop-blur-md z-10">
          <div className="flex items-center space-x-3">
             <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-cyan-600 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-900/20">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
             </div>
             <h1 className="font-bold text-lg tracking-tight">ASC-OS <span className="text-zinc-500 font-normal">Architect</span></h1>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] text-zinc-500 font-bold tracking-wider">ACTIVE ENGINE</span>
              <span className={`text-xs font-mono font-medium ${govState.selectedModel === ImageModel.GEMINI_3_PRO ? 'text-purple-400' : 'text-emerald-400'}`}>
                {govState.selectedModel === ImageModel.GEMINI_3_PRO ? 'GEMINI 3 PRO' : 'GEMINI 2.5 FLASH'}
              </span>
            </div>
            <div className="h-8 w-px bg-zinc-800 hidden md:block"></div>
            <div className="text-xs text-zinc-500 font-mono">
              SECURE • GOVERNED
            </div>
          </div>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-8 space-y-4">
          <div className="max-w-4xl mx-auto w-full pb-20">
            {messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            
            {/* Status Indicator */}
            {statusText && (
               <div className="flex items-center space-x-3 text-emerald-500 animate-pulse ml-4 my-6">
                  <div className="flex space-x-1">
                     <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '0ms'}}/>
                     <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '150ms'}}/>
                     <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-bounce" style={{animationDelay: '300ms'}}/>
                  </div>
                  <span className="text-xs font-mono uppercase tracking-widest">{statusText}</span>
               </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-zinc-800 bg-zinc-900/50 p-6 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto w-full relative">
            
            {/* File Preview Pilled above input */}
            {filePreview && (
              <div className="absolute -top-16 left-0 flex items-center bg-zinc-800 rounded-lg p-2 border border-zinc-700 shadow-lg animate-in slide-in-from-bottom-2 fade-in">
                 <img src={filePreview} alt="upload preview" className="h-10 w-10 object-cover rounded mr-3" />
                 <span className="text-xs text-zinc-300 mr-4 max-w-[150px] truncate">{file?.name}</span>
                 <button onClick={handleClearFile} className="text-zinc-500 hover:text-red-400">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                 </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-4">
               {/* Upload Button */}
               <label className={`flex items-center justify-center w-12 h-12 rounded-xl border border-zinc-700 hover:bg-zinc-800 cursor-pointer transition-colors ${file ? 'text-emerald-500 border-emerald-500/50' : 'text-zinc-400'}`}>
                  <input type="file" className="hidden" onChange={handleFileChange} accept="image/*" />
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
               </label>

               {/* Text Input */}
               <div className="flex-1 relative">
                 <input
                   type="text"
                   value={input}
                   onChange={(e) => setInput(e.target.value)}
                   placeholder={isProcessing ? "Processing..." : "Ask ASC-OS (Analysis, Editing, Creation)..."}
                   disabled={isProcessing}
                   className="w-full h-12 bg-zinc-950 border border-zinc-700 rounded-xl px-4 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20 focus:outline-none transition-all placeholder:text-zinc-600"
                 />
                 <div className="absolute right-3 top-3.5 text-[10px] text-zinc-600 font-mono pointer-events-none hidden md:block">
                    LAYER A: ACTIVE
                 </div>
               </div>

               {/* Submit */}
               <button 
                 type="submit" 
                 disabled={isProcessing || (!input.trim() && !file)}
                 className="h-12 px-6 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-white font-medium transition-colors shadow-lg shadow-emerald-900/20 flex items-center justify-center"
               >
                 {isProcessing ? (
                   <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                     <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                     <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                   </svg>
                 ) : (
                   <svg className="w-5 h-5 transform rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                   </svg>
                 )}
               </button>
            </form>
            
            <p className="text-[10px] text-zinc-600 text-center mt-3">
              ASC-OS enforces P0 Safety & Legal compliance on all outputs.
            </p>
          </div>
        </div>

      </div>
    </div>
  );
};

export default App;
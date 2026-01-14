import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Message, TaskType } from '../types';

interface MessageBubbleProps {
  message: Message;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const [showOriginal, setShowOriginal] = useState(false);
  const [showLogic, setShowLogic] = useState(false);
  
  if (isSystem) return null;

  const downloadImage = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Determine which image to show if comparison is available
  const displayImage = showOriginal && message.originalImageUrl ? message.originalImageUrl : message.imageUrl;

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[80%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        
        {/* Metadata Badge for Model */}
        {!isUser && message.metadata && (
          <div className="flex items-center space-x-2 mb-2 flex-wrap gap-y-1">
            <span className="text-[10px] uppercase font-mono bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded border border-zinc-700">
              {message.type}
            </span>
            {message.metadata.risk && (
              <span className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded border ${
                message.metadata.risk === 'HIGH' ? 'bg-red-900/30 text-red-400 border-red-900' :
                message.metadata.risk === 'MED' ? 'bg-yellow-900/30 text-yellow-400 border-yellow-900' :
                'bg-emerald-900/30 text-emerald-400 border-emerald-900'
              }`}>
                RISK: {message.metadata.risk}
              </span>
            )}
             {message.metadata.thinking && (
               <span className="text-[10px] uppercase font-mono bg-blue-900/30 text-blue-400 px-2 py-0.5 rounded border border-blue-900">
                 THINKING
               </span>
            )}
             {message.metadata.usedSearch && (
               <span className="text-[10px] uppercase font-mono bg-indigo-900/30 text-indigo-400 px-2 py-0.5 rounded border border-indigo-900">
                 SEARCH
               </span>
            )}
            {message.metadata.modelUsed && (
               <span className="text-[10px] uppercase font-mono bg-purple-900/30 text-purple-400 px-2 py-0.5 rounded border border-purple-900 truncate max-w-[150px]">
                 {message.metadata.modelUsed.replace('gemini-', '').replace('-preview', '')}
               </span>
            )}
          </div>
        )}

        <div className={`p-4 rounded-xl text-sm leading-relaxed whitespace-pre-wrap shadow-lg transition-all ${
          isUser 
            ? 'bg-zinc-100 text-zinc-900 rounded-tr-none' 
            : 'bg-zinc-800 text-zinc-200 rounded-tl-none border border-zinc-700'
        }`}>
          {/* Text Content */}
          {message.content && (
             <ReactMarkdown 
               components={{
                  a: ({node, ...props}) => <a {...props} className="text-emerald-400 underline hover:text-emerald-300" target="_blank" rel="noopener noreferrer" />,
                  code: ({node, ...props}) => <code {...props} className="bg-zinc-900/50 px-1 py-0.5 rounded text-xs font-mono text-pink-400" />
               }}
             >
               {message.content}
             </ReactMarkdown>
          )}

          {/* Image Display Area */}
          {message.imageUrl && (
            <div className="mt-4">
               {/* Comparison Toggle */}
               {message.originalImageUrl && (
                 <div className="flex items-center space-x-2 mb-2 bg-zinc-900/50 p-1 rounded-lg w-fit">
                    <button 
                      onClick={() => setShowOriginal(true)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors ${showOriginal ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Original
                    </button>
                    <button 
                      onClick={() => setShowOriginal(false)}
                      className={`px-3 py-1 text-xs font-medium rounded transition-colors ${!showOriginal ? 'bg-emerald-600 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                    >
                      Result
                    </button>
                 </div>
               )}

              <div className="rounded-lg overflow-hidden border border-zinc-700 bg-zinc-950/50 p-1 relative group">
                <img src={displayImage} alt="Generated result" className="max-w-full h-auto rounded" />
                
                {/* Download Button Overlay */}
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button 
                     onClick={() => displayImage && downloadImage(displayImage, `ascos-${Date.now()}.png`)}
                     className="bg-zinc-900/80 hover:bg-zinc-800 text-white p-2 rounded-md backdrop-blur-sm border border-zinc-700 shadow-lg"
                     title="Download Image"
                   >
                     <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                     </svg>
                   </button>
                </div>
              </div>
            </div>
          )}

          {/* User Attached Image (Preview) */}
          {isUser && message.imageUrl && (
             <div className="mt-2 rounded-lg overflow-hidden border border-zinc-300 w-32">
                <img src={message.imageUrl} alt="User attachment" className="w-full h-auto opacity-90" />
             </div>
          )}

          {/* Logic Trace (Thinking) */}
          {!isUser && message.metadata?.executionLog && (
            <div className="mt-6 pt-4 border-t border-zinc-700/50">
               <button 
                 onClick={() => setShowLogic(!showLogic)}
                 className="flex items-center space-x-2 text-[10px] text-zinc-500 hover:text-emerald-400 transition-colors uppercase font-bold tracking-widest mb-2"
               >
                 <svg className={`w-3 h-3 transform transition-transform ${showLogic ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                 </svg>
                 <span>Kernel Logic (System Trace)</span>
               </button>
               
               {showLogic && (
                 <div className="bg-zinc-950 rounded-lg border border-zinc-800 p-3 font-mono text-[10px] overflow-x-auto">
                    <div className="grid grid-cols-2 gap-4 mb-4 border-b border-zinc-900 pb-2">
                       <div>
                          <span className="text-zinc-600 block mb-1">INTENT ANALYSIS</span>
                          <span className="text-emerald-400">{message.metadata.executionLog.routerOutput.taskType}</span>
                       </div>
                       <div>
                          <span className="text-zinc-600 block mb-1">OPERATING MODE</span>
                          <span className="text-blue-400">{message.metadata.executionLog.routerOutput.neededMode}</span>
                       </div>
                    </div>
                    
                    <div className="space-y-1">
                      <span className="text-zinc-600 block mb-2">COMPILED GOVERNOR PROTOCOL (PROMPT)</span>
                      <pre className="text-zinc-400 whitespace-pre-wrap leading-relaxed">
                        {message.metadata.executionLog.compiledPrompt}
                      </pre>
                    </div>
                 </div>
               )}
            </div>
          )}

          {/* Grounding/Search Sources */}
          {!isUser && message.metadata?.groundingMetadata?.groundingChunks && (
            <div className="mt-4 pt-4 border-t border-zinc-700">
               <p className="text-xs text-zinc-500 font-bold mb-2">VERIFIED SOURCES</p>
               <ul className="space-y-1">
                  {message.metadata.groundingMetadata.groundingChunks.map((chunk: any, idx: number) => 
                     chunk.web?.uri ? (
                        <li key={idx}>
                           <a href={chunk.web.uri} target="_blank" rel="noreferrer" className="text-xs text-blue-400 hover:text-blue-300 truncate block max-w-xs">
                              {chunk.web.title || chunk.web.uri}
                           </a>
                        </li>
                     ) : null
                  )}
               </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;
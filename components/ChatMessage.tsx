
import React from 'react';
import { Message } from '../types';
import { IconUser, IconRobot } from './Icons';

interface ChatMessageProps {
  message: Message;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isAssistant = message.role === 'assistant';

  const renderContent = (content: string) => {
    // Basic image markdown detection for the Vision Forge platform
    const imgMatch = content.match(/!\[.*?\]\((data:image\/.*?;base64,.*?)\)/);
    if (imgMatch) {
      return (
        <div className="mt-4 rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl max-w-lg">
          <img src={imgMatch[1]} alt="Generated content" className="w-full h-auto object-cover" />
        </div>
      );
    }

    // Basic code block highlighting for Code Lab
    if (content.includes('```')) {
      const parts = content.split('```');
      return parts.map((part, i) => {
        if (i % 2 === 1) {
          const lines = part.trim().split('\n');
          const lang = lines[0];
          const code = lines.slice(1).join('\n');
          return (
            <div key={i} className="my-4 rounded-xl overflow-hidden bg-black/50 border border-zinc-800">
              <div className="bg-zinc-900 px-4 py-1.5 text-[10px] font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-800 flex justify-between">
                <span>{lang || 'code'}</span>
                <span>RUSH PRO</span>
              </div>
              <pre className="p-4 text-sm font-mono overflow-x-auto text-emerald-400"><code>{code}</code></pre>
            </div>
          );
        }
        return <p key={i} className="whitespace-pre-wrap">{part}</p>;
      });
    }

    return <p className="whitespace-pre-wrap">{content}</p>;
  };

  return (
    <div className={`flex w-full py-6 px-4 md:px-8 ${isAssistant ? 'bg-zinc-900/40' : 'bg-transparent'}`}>
      <div className="max-w-3xl mx-auto flex gap-4 md:gap-6 w-full">
        <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
          isAssistant ? 'bg-blue-600' : 'bg-zinc-800'
        }`}>
          {isAssistant ? <IconRobot className="text-white w-5 h-5" /> : <IconUser className="text-zinc-400 w-5 h-5" />}
        </div>
        
        <div className="flex-1 space-y-2 overflow-hidden">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">
            {isAssistant ? 'Rush AI' : 'You'}
          </p>
          <div className="text-zinc-200 leading-relaxed break-words">
            {message.content ? renderContent(message.content) : (message.isStreaming ? <span className="animate-pulse">|</span> : "")}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatMessage;

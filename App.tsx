
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Message, ChatSession, ModelType, Role, User, Platform } from './types';
import { geminiService } from './services/gemini';
import Sidebar from './components/Sidebar';
import ChatMessage from './components/ChatMessage';
import Auth from './components/Auth';
// Fix: Added missing IconRobot to the imports
import { IconMenu, IconSend, IconPlus, IconImage, IconCode, IconGame, IconChat, IconRobot } from './components/Icons';

const SYSTEM_INSTRUCTIONS: Record<Platform, string> = {
  chat: "You are RUSH AI, a high-performance, intelligent assistant. You are direct, extremely capable at reasoning and creative tasks. Use clear formatting.",
  code: "You are RUSH CODE, an expert senior software engineer. Your goal is to provide production-ready, high-performance code snippets. Use markdown with language hints.",
  game: "You are RUSH GAME FORGE, a specialist in game design and rapid prototyping. Focus on mechanics, storyboards, and HTML5 game scripts. Be creative and structured.",
  image: "" // Handled separately
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [activePlatform, setActivePlatform] = useState<Platform>('chat');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('rush_ai_user');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch (e) { localStorage.removeItem('rush_ai_user'); }
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const savedSessions = localStorage.getItem(`rush_ai_sessions_${user.id}`);
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        setSessions(parsed);
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id);
          setActivePlatform(parsed[0].platform || 'chat');
        } else {
          createNewChat('chat');
        }
      } catch (e) { createNewChat('chat'); }
    } else {
      createNewChat('chat');
    }
  }, [user]);

  useEffect(() => {
    if (user && sessions.length > 0) {
      localStorage.setItem(`rush_ai_sessions_${user.id}`, JSON.stringify(sessions));
    }
  }, [sessions, user]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => scrollToBottom(), [sessions, currentSessionId, scrollToBottom]);

  const handleLogin = (newUser: User) => {
    setUser(newUser);
    localStorage.setItem('rush_ai_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('rush_ai_user');
    setSessions([]);
    setCurrentSessionId(null);
  };

  const createNewChat = (platform: Platform) => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: `New ${platform.charAt(0).toUpperCase() + platform.slice(1)}`,
      messages: [],
      createdAt: Date.now(),
      model: platform === 'chat' ? ModelType.FLASH : ModelType.PRO,
      platform: platform,
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setActivePlatform(platform);
    setIsSidebarOpen(false);
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isStreaming || !currentSessionId) return;

    const currentSession = sessions.find(s => s.id === currentSessionId);
    if (!currentSession) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: Date.now(),
    };

    if (currentSession.messages.length === 0) {
      const newTitle = await geminiService.generateTitle(inputValue);
      setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, title: newTitle } : s));
    }

    const updatedMessages = [...currentSession.messages, userMessage];
    setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: updatedMessages } : s));
    
    setInputValue("");
    setIsStreaming(true);

    if (activePlatform === 'image') {
      try {
        const imageUrl = await geminiService.generateImage(userMessage.content);
        const assistantMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: `![Generated Image](${imageUrl})`,
          timestamp: Date.now(),
        };
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...updatedMessages, assistantMessage] } : s));
      } catch (e) {
        const errorMessage: Message = {
          id: Date.now().toString(),
          role: 'assistant',
          content: "Failed to generate image. Try a different prompt.",
          timestamp: Date.now(),
        };
        setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...updatedMessages, errorMessage] } : s));
      } finally {
        setIsStreaming(false);
      }
      return;
    }

    const assistantId = (Date.now() + 1).toString();
    const assistantMessage: Message = { id: assistantId, role: 'assistant', content: "", timestamp: Date.now(), isStreaming: true };
    setSessions(prev => prev.map(s => s.id === currentSessionId ? { ...s, messages: [...updatedMessages, assistantMessage] } : s));

    try {
      await geminiService.streamChat(
        userMessage.content,
        currentSession.model as ModelType,
        updatedMessages,
        SYSTEM_INSTRUCTIONS[activePlatform],
        (text) => {
          setSessions(prev => prev.map(s => s.id === currentSessionId 
            ? { ...s, messages: s.messages.map(m => m.id === assistantId ? { ...m, content: text } : m) } 
            : s
          ));
        }
      );
    } catch (error) {
       setSessions(prev => prev.map(s => s.id === currentSessionId 
        ? { ...s, messages: s.messages.map(m => m.id === assistantId ? { ...m, content: "Service unavailable.", isStreaming: false } : m) } 
        : s
      ));
    } finally {
      setSessions(prev => prev.map(s => s.id === currentSessionId 
        ? { ...s, messages: s.messages.map(m => m.id === assistantId ? { ...m, isStreaming: false } : m) } 
        : s
      ));
      setIsStreaming(false);
    }
  };

  if (!user) return <Auth onLogin={handleLogin} />;

  const currentSession = sessions.find(s => s.id === currentSessionId);

  return (
    <div className="flex h-screen w-full bg-[#0a0a0a] text-zinc-200 overflow-hidden">
      {isSidebarOpen && <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden" onClick={() => setIsSidebarOpen(false)} />}

      <Sidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        activePlatform={activePlatform}
        onSelectSession={(id) => {
          const session = sessions.find(s => s.id === id);
          if (session) {
            setCurrentSessionId(id);
            setActivePlatform(session.platform);
            setIsSidebarOpen(false);
          }
        }}
        onNewChat={createNewChat}
        onDeleteSession={(id) => {
          const remaining = sessions.filter(s => s.id !== id);
          setSessions(remaining);
          if (currentSessionId === id) {
            if (remaining.length > 0) {
               setCurrentSessionId(remaining[0].id);
               setActivePlatform(remaining[0].platform);
            } else { createNewChat('chat'); }
          }
        }}
        isOpen={isSidebarOpen}
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 flex flex-col min-w-0 bg-transparent relative">
        <header className="h-14 flex items-center justify-between px-4 border-b border-[#222] bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-zinc-800 rounded-lg lg:hidden"><IconMenu /></button>
            <div className="flex items-center gap-2">
               <div className={`p-1 rounded bg-zinc-800 ${
                 activePlatform === 'chat' ? 'text-blue-500' : 
                 activePlatform === 'image' ? 'text-purple-500' :
                 activePlatform === 'code' ? 'text-emerald-500' : 'text-rose-500'
               }`}>
                 {activePlatform === 'chat' ? <IconChat className="w-4 h-4" /> :
                  activePlatform === 'image' ? <IconImage className="w-4 h-4" /> :
                  activePlatform === 'code' ? <IconCode className="w-4 h-4" /> : <IconGame className="w-4 h-4" />}
               </div>
               <span className="text-sm font-bold text-zinc-300 truncate max-w-[200px]">{currentSession?.title || "New Activity"}</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {currentSession?.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <div className={`mb-6 p-4 rounded-2xl border border-zinc-800 shadow-2xl ${
                activePlatform === 'chat' ? 'bg-blue-600/10' : 
                activePlatform === 'image' ? 'bg-purple-600/10' :
                activePlatform === 'code' ? 'bg-emerald-600/10' : 'bg-rose-600/10'
              }`}>
                {activePlatform === 'chat' ? <IconRobot className="w-12 h-12 text-blue-500" /> :
                 activePlatform === 'image' ? <IconImage className="w-12 h-12 text-purple-500" /> :
                 activePlatform === 'code' ? <IconCode className="w-12 h-12 text-emerald-500" /> : <IconGame className="w-12 h-12 text-rose-500" />}
              </div>
              <h2 className="text-3xl font-bold text-white mb-2 shimmer-text">
                {activePlatform === 'chat' ? 'RUSH AGENT' : 
                 activePlatform === 'image' ? 'VISION FORGE' :
                 activePlatform === 'code' ? 'CODE LAB' : 'GAME NEXUS'}
              </h2>
              <p className="text-zinc-500 max-w-sm mb-8 text-sm uppercase tracking-widest font-bold">
                {activePlatform === 'chat' ? 'Global Reasoning Agent' : 
                 activePlatform === 'image' ? 'High-Velocity Image Synth' :
                 activePlatform === 'code' ? 'Expert Code Generation' : 'Prototyping Game Logic'}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl">
                {activePlatform === 'chat' && ["Brainstorm a startup", "Simplify quantum physics"].map(h => <button key={h} onClick={() => setInputValue(h)} className="p-4 bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-left text-sm text-zinc-300 transition-all">{h}</button>)}
                {activePlatform === 'image' && ["Cyberpunk Tokyo 2077", "Abstract cosmic nebula"].map(h => <button key={h} onClick={() => setInputValue(h)} className="p-4 bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-left text-sm text-zinc-300 transition-all">{h}</button>)}
                {activePlatform === 'code' && ["Refactor React Hooks", "Build a Rust web server"].map(h => <button key={h} onClick={() => setInputValue(h)} className="p-4 bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-left text-sm text-zinc-300 transition-all">{h}</button>)}
                {activePlatform === 'game' && ["RPG dialogue system", "Platformer level design"].map(h => <button key={h} onClick={() => setInputValue(h)} className="p-4 bg-zinc-900/50 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-left text-sm text-zinc-300 transition-all">{h}</button>)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col">
              {currentSession?.messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              <div ref={messagesEndRef} className="h-24" />
            </div>
          )}
        </div>

        <div className="p-4 pb-8 md:p-6 md:pb-12 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a] to-transparent">
          <div className="max-w-3xl mx-auto relative group">
            <textarea
              ref={inputRef}
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
              placeholder={`Describe your ${activePlatform} request...`}
              className={`w-full bg-zinc-900/80 border border-zinc-800 text-white rounded-2xl py-4 pl-5 pr-14 focus:outline-none focus:ring-2 focus:border-opacity-0 transition-all resize-none max-h-48 shadow-xl backdrop-blur-xl ${
                activePlatform === 'chat' ? 'focus:ring-blue-600/40' :
                activePlatform === 'image' ? 'focus:ring-purple-600/40' :
                activePlatform === 'code' ? 'focus:ring-emerald-600/40' : 'focus:ring-rose-600/40'
              }`}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = `${Math.min(target.scrollHeight, 192)}px`;
              }}
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isStreaming}
              className={`absolute right-3 bottom-3 p-2 rounded-xl transition-all ${
                inputValue.trim() && !isStreaming
                  ? (activePlatform === 'chat' ? 'bg-blue-600' : activePlatform === 'image' ? 'bg-purple-600' : activePlatform === 'code' ? 'bg-emerald-600' : 'bg-rose-600') + ' text-white shadow-lg'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              {isStreaming ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <IconSend className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;


import React from 'react';
import { ChatSession, User, Platform } from '../types';
import { IconPlus, IconTrash, IconRobot, IconChat, IconImage, IconCode, IconGame } from './Icons';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  activePlatform: Platform;
  onSelectSession: (id: string) => void;
  onNewChat: (platform: Platform) => void;
  onDeleteSession: (id: string) => void;
  isOpen: boolean;
  user: User | null;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  activePlatform,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  isOpen,
  user,
  onLogout
}) => {
  const platforms = [
    { id: 'chat' as Platform, name: 'Agent Chat', icon: IconChat, color: 'text-blue-500' },
    { id: 'image' as Platform, name: 'Vision Forge', icon: IconImage, color: 'text-purple-500' },
    { id: 'code' as Platform, name: 'Code Lab', icon: IconCode, color: 'text-emerald-500' },
    { id: 'game' as Platform, name: 'Game Nexus', icon: IconGame, color: 'text-rose-500' },
  ];

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#0d0d0d] border-r border-[#222] transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-[#222]">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-1.5 bg-blue-600 rounded-lg">
              <IconRobot className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">RUSH <span className="text-blue-500">AI</span></h1>
          </div>
          
          <div className="grid grid-cols-2 gap-2 mb-4">
            {platforms.map((p) => (
              <button
                key={p.id}
                onClick={() => onNewChat(p.id)}
                className={`flex flex-col items-center gap-2 py-3 px-2 rounded-xl border border-zinc-800 transition-all ${
                  activePlatform === p.id ? 'bg-zinc-800 border-zinc-700' : 'bg-zinc-900/50 hover:bg-zinc-800'
                }`}
              >
                <p.icon className={`w-5 h-5 ${p.color}`} />
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">{p.id}</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => onNewChat(activePlatform)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-sm font-bold rounded-xl transition-all shadow-lg shadow-blue-600/10"
          >
            <IconPlus className="w-4 h-4" />
            New {activePlatform.charAt(0).toUpperCase() + activePlatform.slice(1)}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-2 custom-scrollbar">
          <p className="px-3 mb-2 text-[10px] font-black text-zinc-600 uppercase tracking-[0.2em]">Recent Activities</p>
          <div className="space-y-1">
            {sessions.filter(s => s.platform === activePlatform).map((session) => (
              <div
                key={session.id}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 ${
                  currentSessionId === session.id
                    ? 'bg-zinc-800 border border-zinc-700 text-white shadow-inner'
                    : 'text-zinc-400 hover:bg-zinc-900/50 hover:text-zinc-200'
                }`}
                onClick={() => onSelectSession(session.id)}
              >
                <div className="flex-1 truncate text-sm font-medium">
                  {session.title || "Untitled Activity"}
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-all"
                >
                  <IconTrash className="w-4 h-4" />
                </button>
              </div>
            ))}
            {sessions.filter(s => s.platform === activePlatform).length === 0 && (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-zinc-600 italic">No history here yet.</p>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 border-t border-[#222]">
          <div className="flex items-center gap-3 px-2 py-2 bg-zinc-900/40 rounded-xl border border-transparent hover:border-zinc-800 transition-all">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center overflow-hidden border border-zinc-800 shadow-lg">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-bold text-white uppercase">{user?.name?.charAt(0)}</span>
              )}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{user?.name || 'User'}</p>
              <p className="text-[10px] text-zinc-500 truncate uppercase tracking-widest font-bold">Pro Account</p>
            </div>
            <button 
              onClick={onLogout}
              className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors rounded-lg hover:bg-red-400/10"
              title="Logout"
            >
              <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

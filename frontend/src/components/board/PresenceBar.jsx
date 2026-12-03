import React from 'react';
import { useSocket } from '../../context/SocketContext';
import { Users, Eye } from 'lucide-react';

export const PresenceBar = ({ activeUsers }) => {
  return (
    <div className="flex items-center gap-2 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-xl">
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
        <Eye className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
        <span className="hidden sm:inline">Viewing Board:</span>
      </div>

      <div className="flex items-center -space-x-2 overflow-hidden">
        {activeUsers.length === 0 ? (
          <span className="text-xs text-slate-500 italic">Just you</span>
        ) : (
          activeUsers.map((u, i) => (
            <div
              key={u.socketId || i}
              className="relative group"
              title={`${u.name} (${u.role || 'Collaborator'})`}
            >
              <img
                src={u.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.email || u.name}`}
                alt={u.name}
                className="w-6 h-6 rounded-full border-2 border-slate-900 object-cover bg-slate-800"
              />
              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-slate-900" />
            </div>
          ))
        )}
      </div>

      <span className="text-[11px] font-bold text-slate-400 px-1.5 py-0.5 rounded-md bg-slate-800/80 border border-slate-700">
        {activeUsers.length} online
      </span>
    </div>
  );
};

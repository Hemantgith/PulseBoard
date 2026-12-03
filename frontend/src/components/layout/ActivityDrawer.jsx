import React from 'react';
import { useSocket } from '../../context/SocketContext';
import { X, Zap, User, Clock, Activity } from 'lucide-react';

export const ActivityDrawer = ({ isOpen, onClose }) => {
  const { liveActivities } = useSocket();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-80 bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-bold text-slate-100">Live Activity Trail</h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-800 text-slate-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {liveActivities.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs italic">
            Waiting for live actions and automated events...
          </div>
        ) : (
          liveActivities.map((act, idx) => (
            <div
              key={idx}
              className={`p-3 rounded-xl border text-xs space-y-1 ${
                act.actorType === 'automation'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] opacity-70">
                <span className="flex items-center gap-1 font-bold">
                  {act.actorType === 'automation' ? (
                    <>
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span>BullMQ Automation</span>
                    </>
                  ) : (
                    <>
                      <User className="w-3 h-3 text-indigo-400" />
                      <span>{act.userName || 'User'}</span>
                    </>
                  )}
                </span>
                <span>{new Date(act.timestamp || Date.now()).toLocaleTimeString()}</span>
              </div>
              <p className="text-xs leading-relaxed font-medium">
                {act.action || act.message || `Processed ${act.taskKey || ''}`}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

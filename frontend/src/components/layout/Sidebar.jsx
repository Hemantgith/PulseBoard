import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Kanban,
  Zap,
  Users,
  FolderPlus,
  ChevronRight,
  FolderKanban,
  ShieldAlert,
} from 'lucide-react';

export const Sidebar = ({
  projects,
  selectedProject,
  onSelectProject,
  activeTab,
  onSelectTab,
  onCreateProject,
}) => {
  const { role, canEditTasks, canManageWorkflows, canManageMembers } = useAuth();

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-900/50 flex flex-col justify-between p-3 shrink-0 select-none">
      <div className="space-y-6">
        {/* Navigation Tabs */}
        <div>
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-3 mb-2">
            Workspace Navigation
          </div>
          <nav className="space-y-1">
            <button
              onClick={() => onSelectTab('board')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'board'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Kanban className="w-4 h-4" />
              <span>Kanban Board</span>
            </button>

            <button
              onClick={() => onSelectTab('automations')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'automations'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Automations (BullMQ)</span>
              </div>
              {!canManageWorkflows && (
                <span className="text-[10px] px-1 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                  Read Only
                </span>
              )}
            </button>

            <button
              onClick={() => onSelectTab('members')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'members'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-blue-400" />
                <span>Team & RBAC</span>
              </div>
              <span className="text-[10px] px-1 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                {role}
              </span>
            </button>
          </nav>
        </div>

        {/* Projects Section */}
        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Projects
            </span>
            {canEditTasks && (
              <button
                onClick={onCreateProject}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition"
                title="Create Project"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="space-y-1 max-h-60 overflow-y-auto">
            {projects.length === 0 ? (
              <div className="text-xs text-slate-500 px-3 py-2 italic">
                No projects found in this organization.
              </div>
            ) : (
              projects.map((proj) => (
                <button
                  key={proj._id}
                  onClick={() => {
                    onSelectProject(proj);
                    if (activeTab !== 'board') onSelectTab('board');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                    selectedProject?._id === proj._id
                      ? 'bg-slate-800 text-slate-100 border border-slate-700 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="w-5 h-5 rounded-md bg-indigo-500/20 text-indigo-400 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                      {proj.key}
                    </span>
                    <span className="truncate">{proj.name}</span>
                  </div>
                  {proj.stats && (
                    <span className="text-[10px] text-slate-500">
                      {proj.stats.completed}/{proj.stats.total}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* RBAC Security Scope Info Footer */}
      <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
          <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
          <span>Tenant RBAC Scope</span>
        </div>
        <p className="text-[10px] text-slate-500 leading-relaxed">
          Strict tenant data isolation active. Authenticated role: <strong className="text-slate-300">{role}</strong>.
          {role === 'Viewer' && ' (Read-only access)'}
          {role === 'Member' && ' (Task editor access)'}
          {role === 'Admin' && ' (Full project & rule admin)'}
          {role === 'Owner' && ' (Organization owner)'}
        </p>
      </div>
    </aside>
  );
};

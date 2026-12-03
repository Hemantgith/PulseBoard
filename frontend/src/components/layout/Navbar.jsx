import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  Activity,
  Layers,
  Shield,
  Radio,
  LogOut,
  ChevronDown,
  Building2,
  UserCheck,
  Zap,
} from 'lucide-react';

const ROLE_COLORS = {
  Owner: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  Admin: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  Member: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  Viewer: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
};

export const Navbar = ({ onOpenActivity }) => {
  const { user, currentTenant, tenants, role, switchTenant, logout, login } = useAuth();
  const { isConnected, liveActivities } = useSocket();
  const [tenantDropdownOpen, setTenantDropdownOpen] = useState(false);
  const [personaSwitching, setPersonaSwitching] = useState(false);

  // Quick switch test personas to demonstrate RBAC and isolation
  const testPersonas = [
    { label: 'Owner (Acme)', email: 'owner@acme.com', role: 'Owner' },
    { label: 'Admin (Acme)', email: 'admin@acme.com', role: 'Admin' },
    { label: 'Member (Acme)', email: 'member@acme.com', role: 'Member' },
    { label: 'Viewer (Acme)', email: 'viewer@acme.com', role: 'Viewer' },
    { label: 'Noah (Nexus Org)', email: 'owner@nexus.com', role: 'Owner (Nexus)' },
  ];

  const handleQuickLogin = async (email) => {
    try {
      setPersonaSwitching(true);
      await login(email, 'Password123!');
      window.location.reload();
    } catch (err) {
      console.error(err);
    } finally {
      setPersonaSwitching(false);
    }
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/80 backdrop-blur-md px-4 flex items-center justify-between z-30 shrink-0 select-none">
      {/* Brand & Organization Selector */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
              PulseBoard
            </h1>
          </div>
        </div>

        {/* Tenant Organization Switcher */}
        <div className="relative">
          <button
            onClick={() => setTenantDropdownOpen(!tenantDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-xs font-semibold transition"
          >
            <Building2 className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-slate-200">{currentTenant?.name || 'Select Workspace'}</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-700 text-slate-300 uppercase tracking-wider">
              {currentTenant?.plan || 'pro'}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {tenantDropdownOpen && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-2 z-50">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 py-1">
                Your Organizations
              </div>
              <div className="space-y-1 mt-1">
                {tenants.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setTenantDropdownOpen(false);
                      switchTenant(t.id);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition ${
                      t.id === currentTenant?.id
                        ? 'bg-indigo-600/20 text-indigo-300 font-bold border border-indigo-500/30'
                        : 'hover:bg-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="truncate">{t.name}</span>
                    <span className="text-[10px] opacity-70 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
                      {t.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RBAC Persona Quick-Switcher (For fast testing across Owner/Admin/Member/Viewer) */}
      <div className="hidden lg:flex items-center gap-1.5 bg-slate-950/80 px-2.5 py-1 rounded-xl border border-slate-800/80">
        <span className="text-[11px] text-slate-400 font-medium mr-1 flex items-center gap-1">
          <UserCheck className="w-3 h-3 text-indigo-400" /> Persona:
        </span>
        {testPersonas.map((p) => {
          const isCurrent = user?.email === p.email;
          return (
            <button
              key={p.email}
              disabled={personaSwitching || isCurrent}
              onClick={() => handleQuickLogin(p.email)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                isCurrent
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Real-time Status, Audit Stream & User Menu */}
      <div className="flex items-center gap-3">
        {/* Real-time Socket Indicator */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
            isConnected
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
          }`}
          title={isConnected ? 'Real-time WebSocket connected' : 'Connecting to WebSocket...'}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
            }`}
          />
          <Radio className="w-3 h-3" />
          <span className="hidden sm:inline">{isConnected ? 'Live Sync' : 'Offline'}</span>
        </div>

        {/* Live Activity Trigger Bell */}
        <button
          onClick={onOpenActivity}
          className="relative p-2 rounded-lg bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 transition"
          title="View Live Activity & Automations"
        >
          <Zap className="w-4 h-4 text-amber-400" />
          {liveActivities.length > 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-500 text-[9px] font-bold text-white flex items-center justify-center">
              {liveActivities.length}
            </span>
          )}
        </button>

        {/* Current User & Role Badge */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
          <div className="text-right hidden sm:block">
            <div className="text-xs font-semibold text-slate-200">{user?.name}</div>
            <div className="flex justify-end mt-0.5">
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded border ${
                  ROLE_COLORS[role] || ROLE_COLORS.Viewer
                }`}
              >
                {role}
              </span>
            </div>
          </div>

          <img
            src={user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.email}`}
            alt={user?.name}
            className="w-8 h-8 rounded-full border border-slate-700 object-cover bg-slate-800"
          />

          <button
            onClick={logout}
            className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};

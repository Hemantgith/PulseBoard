import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Activity,
  Shield,
  Zap,
  Users,
  Lock,
  ArrowRight,
  Sparkles,
  Building2,
} from 'lucide-react';

export const LoginPage = () => {
  const { login, register, error } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('owner@acme.com');
  const [password, setPassword] = useState('Password123!');
  const [orgName, setOrgName] = useState('Acme Corp');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);
    setLoading(true);
    try {
      if (isRegister) {
        await register(name, email, password, orgName);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail) => {
    setLocalError(null);
    setLoading(true);
    try {
      await login(demoEmail, 'Password123!');
    } catch (err) {
      setLocalError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background glow accents */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 z-10">
        {/* Brand Logo Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 shadow-xl shadow-indigo-500/20 mb-2">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
            PulseBoard
          </h1>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
            Multi-tenant project management with real-time sync & BullMQ workflow automations
          </p>
        </div>

        {/* 1-Click Demo Persona Switcher */}
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>1-Click Test Personas (Seed Accounts)</span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleQuickLogin('owner@acme.com')}
              disabled={loading}
              className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-amber-300 font-semibold text-left transition"
            >
              <div className="font-bold text-[11px]">👑 Owner (Acme)</div>
              <div className="text-[10px] opacity-70">owner@acme.com</div>
            </button>

            <button
              onClick={() => handleQuickLogin('admin@acme.com')}
              disabled={loading}
              className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 text-purple-300 font-semibold text-left transition"
            >
              <div className="font-bold text-[11px]">🛡️ Admin (Acme)</div>
              <div className="text-[10px] opacity-70">admin@acme.com</div>
            </button>

            <button
              onClick={() => handleQuickLogin('member@acme.com')}
              disabled={loading}
              className="p-2 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-300 font-semibold text-left transition"
            >
              <div className="font-bold text-[11px]">✏️ Member (Acme)</div>
              <div className="text-[10px] opacity-70">member@acme.com</div>
            </button>

            <button
              onClick={() => handleQuickLogin('viewer@acme.com')}
              disabled={loading}
              className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-300 font-semibold text-left transition"
            >
              <div className="font-bold text-[11px]">👀 Viewer (Acme)</div>
              <div className="text-[10px] opacity-70">viewer@acme.com</div>
            </button>
          </div>

          <button
            onClick={() => handleQuickLogin('owner@nexus.com')}
            disabled={loading}
            className="w-full p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 font-semibold text-xs text-left flex items-center justify-between transition"
          >
            <div>
              <span className="font-bold text-[11px] text-cyan-300">🏢 Nexus Org Owner (Data Isolation Test)</span>
              <div className="text-[10px] text-slate-400">owner@nexus.com</div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>

        {/* Auth Form Box */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4">
          <div className="flex border-b border-slate-800 pb-2">
            <button
              onClick={() => setIsRegister(false)}
              className={`flex-1 pb-2 text-xs font-bold transition border-b-2 ${
                !isRegister
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => setIsRegister(true)}
              className={`flex-1 pb-2 text-xs font-bold transition border-b-2 ${
                isRegister
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {(localError || error) && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {localError || error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Acme Technologies"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
            >
              {loading ? 'Please wait...' : isRegister ? 'Create Organization' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

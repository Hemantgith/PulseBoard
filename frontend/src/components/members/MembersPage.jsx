import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  UserPlus,
  Shield,
  Trash2,
  CheckCircle,
  X,
  ShieldAlert,
  Crown,
} from 'lucide-react';

const ROLES = ['Owner', 'Admin', 'Member', 'Viewer'];

const ROLE_BADGES = {
  Owner: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  Admin: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
  Member: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  Viewer: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
};

export const MembersPage = () => {
  const { canManageMembers, isOwner, role } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Member');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const loadMembers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/tenants/current/members');
      setMembers(res.data.members || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleRoleChange = async (memberId, newRole) => {
    if (!canManageMembers) return;
    try {
      await api.patch(`/tenants/current/members/${memberId}`, { role: newRole });
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!canManageMembers || !window.confirm('Remove member from organization?')) return;
    try {
      await api.delete(`/tenants/current/members/${memberId}`);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (err) {
      alert(err.message);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail) return;

    try {
      setSaving(true);
      setError(null);
      const res = await api.post('/tenants/current/members', {
        email: inviteEmail.trim(),
        role: inviteRole,
      });

      setMembers((prev) => [...prev, res.data.member]);
      setIsInviteOpen(false);
      setInviteEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Users className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-100">Team Members & RBAC</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Manage organization members and role permissions (Owner, Admin, Member, Viewer).
          </p>
        </div>

        {canManageMembers && (
          <button
            onClick={() => setIsInviteOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add / Invite Member</span>
          </button>
        )}
      </div>

      {/* RBAC Hierarchy Explainer */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-amber-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <Crown className="w-3.5 h-3.5" />
            <span>Owner</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Full control over billing, tenant configuration, and member management.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-purple-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-purple-400">
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Manage projects, automations, invite members, and configure workflow rules.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-blue-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-blue-400">
            <Users className="w-3.5 h-3.5" />
            <span>Member</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Create and edit tasks, move board cards, and participate in projects.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-emerald-500/20 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>Viewer</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Strict read-only access. Cannot mutate tasks, projects, or settings.
          </p>
        </div>
      </div>

      {/* Members Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-200">Organization Roster</h3>
          <span className="text-xs text-slate-400">{members.length} Total Members</span>
        </div>

        <div className="divide-y divide-slate-800/60">
          {members.map((m) => (
            <div
              key={m.id}
              className="p-4 flex items-center justify-between hover:bg-slate-800/30 transition"
            >
              <div className="flex items-center gap-3">
                <img
                  src={
                    m.user?.avatar ||
                    `https://api.dicebear.com/7.x/bottts/svg?seed=${m.user?.email || m.id}`
                  }
                  alt={m.user?.name}
                  className="w-10 h-10 rounded-full border border-slate-700 object-cover bg-slate-800"
                />
                <div>
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-2">
                    <span>{m.user?.name || 'Unnamed User'}</span>
                    <span
                      className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md border ${
                        ROLE_BADGES[m.role] || ROLE_BADGES.Viewer
                      }`}
                    >
                      {m.role}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">{m.user?.email}</div>
                </div>
              </div>

              {/* Role dropdown & actions */}
              <div className="flex items-center gap-3">
                {canManageMembers && m.role !== 'Owner' ? (
                  <select
                    value={m.role}
                    onChange={(e) => handleRoleChange(m.id, e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r} disabled={r === 'Owner' && !isOwner}>
                        {r}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs text-slate-500 font-medium">{m.role}</span>
                )}

                {canManageMembers && m.role !== 'Owner' && (
                  <button
                    onClick={() => handleRemoveMember(m.id)}
                    className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition"
                    title="Remove member"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Invite Member Modal */}
      {isInviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">Add Member to Organization</h3>
              <button
                onClick={() => setIsInviteOpen(false)}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="p-5 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="collaborator@example.com"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Assigned RBAC Role
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Admin">Admin (Can manage projects and automations)</option>
                  <option value="Member">Member (Can create and edit tasks)</option>
                  <option value="Viewer">Viewer (Read only)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsInviteOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
                >
                  {saving ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { X, Plus, Trash2, Zap, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const TRIGGERS = [
  { id: 'TASK_STATUS_CHANGED', label: 'When task status changes' },
  { id: 'TASK_PRIORITY_CHANGED', label: 'When task priority changes' },
  { id: 'TASK_CREATED', label: 'When a new task is created' },
  { id: 'TASK_ASSIGNED', label: 'When task is assigned' },
];

const FIELDS = [
  { id: 'status', label: 'Status' },
  { id: 'priority', label: 'Priority' },
  { id: 'tags', label: 'Tags' },
];

const OPERATORS = [
  { id: 'equals', label: 'Equals (==)' },
  { id: 'not_equals', label: 'Does not equal (!=)' },
  { id: 'contains', label: 'Contains' },
];

const ACTION_TYPES = [
  { id: 'UPDATE_FIELD', label: 'Update Task Field' },
  { id: 'ADD_TAG', label: 'Add Tag' },
  { id: 'LOG_ACTIVITY', label: 'Log Audit Activity' },
];

export const WorkflowBuilderModal = ({ isOpen, onClose, onSave, projects }) => {
  const { canManageWorkflows } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [triggerType, setTriggerType] = useState('TASK_STATUS_CHANGED');
  const [conditions, setConditions] = useState([
    { field: 'status', operator: 'equals', value: 'done' },
  ]);
  const [actions, setActions] = useState([
    { type: 'UPDATE_FIELD', payload: { field: 'priority', value: 'low' } },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleAddCondition = () => {
    setConditions([...conditions, { field: 'status', operator: 'equals', value: '' }]);
  };

  const handleRemoveCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const handleUpdateCondition = (index, field, value) => {
    const updated = [...conditions];
    updated[index][field] = value;
    setConditions(updated);
  };

  const handleAddAction = () => {
    setActions([
      ...actions,
      { type: 'ADD_TAG', payload: { value: 'auto-processed' } },
    ]);
  };

  const handleRemoveAction = (index) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleUpdateAction = (index, updates) => {
    const updated = [...actions];
    updated[index] = { ...updated[index], ...updates };
    setActions(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canManageWorkflows) return;
    if (!name.trim()) {
      setError('Rule name is required');
      return;
    }
    if (actions.length === 0) {
      setError('At least one action is required');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const ruleData = {
        name: name.trim(),
        description: description.trim(),
        projectId: projectId || null,
        trigger: { type: triggerType },
        conditions,
        actions,
        isActive: true,
      };

      await onSave(ruleData);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">Create Workflow Automation</h3>
              <p className="text-[11px] text-slate-400">
                Trigger → Condition → Action pipeline powered by BullMQ & Redis
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {error}
            </div>
          )}

          {/* Rule Name & Scope */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Rule Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Auto-Escalate High Priority Tasks"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Project Scope
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="">All Projects in Organization</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.key})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SECTION 1: TRIGGER */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <span className="w-5 h-5 rounded-full bg-amber-500/20 flex items-center justify-center text-[10px]">
                1
              </span>
              <span>WHEN THIS HAPPENS (TRIGGER)</span>
            </div>
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2 text-xs text-slate-100 font-medium focus:outline-none focus:border-indigo-500"
            >
              {TRIGGERS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* SECTION 2: CONDITIONS */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <span className="w-5 h-5 rounded-full bg-cyan-500/20 flex items-center justify-center text-[10px]">
                  2
                </span>
                <span>IF CONDITIONS MATCH (AND)</span>
              </div>
              <button
                type="button"
                onClick={handleAddCondition}
                className="flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300"
              >
                <Plus className="w-3.5 h-3.5" /> Add Condition
              </button>
            </div>

            {conditions.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No conditions (Runs for all events)</p>
            ) : (
              conditions.map((cond, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={cond.field}
                    onChange={(e) => handleUpdateCondition(idx, 'field', e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    {FIELDS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={cond.operator}
                    onChange={(e) => handleUpdateCondition(idx, 'operator', e.target.value)}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    {OPERATORS.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Value (e.g. done / urgent)"
                    value={cond.value}
                    onChange={(e) => handleUpdateCondition(idx, 'value', e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveCondition(idx)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* SECTION 3: ACTIONS */}
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <span className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center text-[10px]">
                  3
                </span>
                <span>THEN PERFORM ACTIONS</span>
              </div>
              <button
                type="button"
                onClick={handleAddAction}
                className="flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300"
              >
                <Plus className="w-3.5 h-3.5" /> Add Action
              </button>
            </div>

            {actions.map((act, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <select
                    value={act.type}
                    onChange={(e) => handleUpdateAction(idx, { type: e.target.value })}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200 font-semibold"
                  >
                    {ACTION_TYPES.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>

                  {actions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveAction(idx)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Action Payload Configuration */}
                {act.type === 'UPDATE_FIELD' && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={act.payload?.field || 'priority'}
                      onChange={(e) =>
                        handleUpdateAction(idx, {
                          payload: { ...act.payload, field: e.target.value },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                    >
                      <option value="priority">Set Priority</option>
                      <option value="status">Set Status / Column</option>
                    </select>

                    <input
                      type="text"
                      placeholder="New Value (e.g. low / in_progress)"
                      value={act.payload?.value || ''}
                      onChange={(e) =>
                        handleUpdateAction(idx, {
                          payload: { ...act.payload, value: e.target.value },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                    />
                  </div>
                )}

                {act.type === 'ADD_TAG' && (
                  <input
                    type="text"
                    placeholder="Tag name (e.g. auto-completed)"
                    value={act.payload?.value || ''}
                    onChange={(e) =>
                      handleUpdateAction(idx, {
                        payload: { ...act.payload, value: e.target.value },
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                  />
                )}

                {act.type === 'LOG_ACTIVITY' && (
                  <input
                    type="text"
                    placeholder="Audit log message..."
                    value={act.payload?.message || ''}
                    onChange={(e) =>
                      handleUpdateAction(idx, {
                        payload: { ...act.payload, message: e.target.value },
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                  />
                )}
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !canManageWorkflows}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
            >
              {saving ? 'Creating Rule...' : 'Save Automation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { WorkflowBuilderModal } from './WorkflowBuilderModal';
import {
  Zap,
  Plus,
  Play,
  Trash2,
  CheckCircle,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
  Server,
  Layers,
  ArrowRight,
} from 'lucide-react';

export const AutomationsPage = ({ projects }) => {
  const { canManageWorkflows, role } = useAuth();
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testingRuleId, setTestingRuleId] = useState(null);

  const loadWorkflows = async () => {
    try {
      setLoading(true);
      const res = await api.get('/workflows');
      setWorkflows(res.data.rules || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const handleToggleActive = async (rule) => {
    if (!canManageWorkflows) return;
    try {
      const res = await api.patch(`/workflows/${rule._id}`, {
        isActive: !rule.isActive,
      });
      setWorkflows((prev) => prev.map((w) => (w._id === rule._id ? res.data.rule : w)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWorkflow = async (ruleId) => {
    if (!canManageWorkflows || !window.confirm('Delete this automation rule?')) return;
    try {
      await api.delete(`/workflows/${ruleId}`);
      setWorkflows((prev) => prev.filter((w) => w._id !== ruleId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveWorkflow = async (ruleData) => {
    const res = await api.post('/workflows', ruleData);
    setWorkflows((prev) => [res.data.rule, ...prev]);
  };

  // Live test of BullMQ automation worker
  const handleTestRule = async (rule) => {
    try {
      setTestingRuleId(rule._id);
      setTestResult(null);

      // Fetch a task from the project to test against
      const tasksRes = await api.get(`/tasks/project/${rule.projectId?._id || projects[0]?._id}`);
      const testTask = tasksRes.data.tasks?.[0];

      if (!testTask) {
        setTestResult({
          error: 'No tasks found in project to test against. Please create a task first.',
        });
        return;
      }

      const res = await api.post(`/workflows/${rule._id}/test`, {
        taskId: testTask._id,
      });

      setTestResult({
        success: true,
        message: res.data.message,
        taskKey: res.data.data?.task?.taskKey,
      });

      // Reload stats
      loadWorkflows();
    } catch (err) {
      setTestResult({ error: err.message });
    } finally {
      setTestingRuleId(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Zap className="w-4 h-4" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-100">Workflow Automations</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Decoupled event-driven rules processed asynchronously via <strong>BullMQ + Redis</strong>.
          </p>
        </div>

        {canManageWorkflows ? (
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Automation Rule</span>
          </button>
        ) : (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-400">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Admins and Owners can create automation rules</span>
          </div>
        )}
      </div>

      {/* BullMQ Architecture Indicator */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-slate-200">BullMQ Background Engine Active</div>
            <div className="text-[11px] text-slate-400">
              Domain events &rarr; Redis Job Queue &rarr; Idempotent Worker Evaluation &rarr; Real-time Socket Broadcast
            </div>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-bold text-[11px]">
          Worker Online
        </span>
      </div>

      {/* Test Execution Result Banner */}
      {testResult && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            testResult.success
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {testResult.success ? (
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400" />
            )}
            <span>{testResult.message || testResult.error}</span>
          </div>
          <button
            onClick={() => setTestResult(null)}
            className="text-xs font-bold underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Rules List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 text-slate-500 text-xs">Loading automation rules...</div>
        ) : workflows.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-slate-800 rounded-2xl">
            <Zap className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <h4 className="text-sm font-semibold text-slate-300">No automation rules yet</h4>
            <p className="text-xs text-slate-500 mt-1">
              Create your first rule to automate task movements, tags, and field updates.
            </p>
          </div>
        ) : (
          workflows.map((rule) => (
            <div
              key={rule._id}
              className={`p-5 rounded-2xl bg-slate-900/70 border transition-all ${
                rule.isActive ? 'border-slate-800 hover:border-slate-700' : 'border-slate-800/40 opacity-60'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                {/* Left: Rule Info & Logic Flow */}
                <div className="space-y-3 flex-1 min-w-[280px]">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        rule.isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'
                      }`}
                    />
                    <h3 className="text-sm font-bold text-slate-100">{rule.name}</h3>
                    {rule.projectId && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        {rule.projectId.name}
                      </span>
                    )}
                  </div>

                  {rule.description && (
                    <p className="text-xs text-slate-400 leading-relaxed">{rule.description}</p>
                  )}

                  {/* Visual Trigger -> Condition -> Action Steps */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20">
                      ⚡ Trigger: {rule.trigger?.type}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-300 font-semibold border border-cyan-500/20">
                      🔍 {rule.conditions?.length || 0} Condition(s)
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-600" />
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 font-semibold border border-emerald-500/20">
                      🎯 {rule.actions?.length || 0} Action(s)
                    </span>
                  </div>
                </div>

                {/* Right: Execution Stats & Controls */}
                <div className="flex items-center gap-3">
                  <div className="text-right text-[11px] text-slate-500">
                    <div>Executions: <strong className="text-slate-300">{rule.executionCount || 0}</strong></div>
                    {rule.lastExecutedAt && (
                      <div>Last run: {new Date(rule.lastExecutedAt).toLocaleTimeString()}</div>
                    )}
                  </div>

                  {/* Test Rule Button */}
                  {canManageWorkflows && (
                    <button
                      onClick={() => handleTestRule(rule)}
                      disabled={testingRuleId === rule._id}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
                      title="Simulate event and execute rule immediately"
                    >
                      <Play className="w-3 h-3 text-amber-400" />
                      <span>{testingRuleId === rule._id ? 'Testing...' : 'Test Run'}</span>
                    </button>
                  )}

                  {/* Toggle Active */}
                  {canManageWorkflows && (
                    <button
                      onClick={() => handleToggleActive(rule)}
                      className="text-slate-400 hover:text-slate-200 transition"
                      title={rule.isActive ? 'Disable rule' : 'Enable rule'}
                    >
                      {rule.isActive ? (
                        <ToggleRight className="w-6 h-6 text-indigo-400" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-slate-600" />
                      )}
                    </button>
                  )}

                  {/* Delete Rule */}
                  {canManageWorkflows && (
                    <button
                      onClick={() => handleDeleteWorkflow(rule._id)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-400 transition"
                      title="Delete rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Rule Modal */}
      <WorkflowBuilderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveWorkflow}
        projects={projects}
      />
    </div>
  );
};

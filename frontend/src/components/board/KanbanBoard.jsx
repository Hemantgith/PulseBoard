import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/client';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { KanbanColumn } from './KanbanColumn';
import { TaskModal } from './TaskModal';
import { PresenceBar } from './PresenceBar';
import {
  Search,
  Filter,
  Plus,
  Zap,
  Sparkles,
  RefreshCw,
  FolderKanban,
} from 'lucide-react';

export const KanbanBoard = ({ project, members }) => {
  const { currentTenant, canEditTasks } = useAuth();
  const { socket, joinProject, leaveProject, activeProjectUsers } = useSocket();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [selectedTask, setSelectedTask] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [initialStatusForModal, setInitialStatusForModal] = useState('todo');
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const [automationToast, setAutomationToast] = useState(null);

  // Fetch tasks for current project
  const loadTasks = useCallback(async () => {
    if (!project?._id) return;
    try {
      setLoading(true);
      const res = await api.get(`/tasks/project/${project._id}`);
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error('Failed to load tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [project?._id]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Real-time socket room subscription & listeners
  useEffect(() => {
    if (!project?._id || !socket) return;

    joinProject(project._id);

    const handleTaskCreated = ({ task }) => {
      if (task.projectId === project._id) {
        setTasks((prev) => [...prev.filter((t) => t._id !== task._id), task]);
        triggerHighlight(task._id);
      }
    };

    const handleTaskUpdated = ({ task, byAutomation, ruleName }) => {
      if (task.projectId === project._id) {
        setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
        triggerHighlight(task._id);

        if (byAutomation) {
          setAutomationToast({
            ruleName: ruleName || 'Automation Rule',
            taskKey: task.taskKey,
            title: task.title,
          });
          setTimeout(() => setAutomationToast(null), 4000);
        }
      }
    };

    const handleTaskDeleted = ({ taskId }) => {
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
    };

    socket.on('task:created', handleTaskCreated);
    socket.on('task:updated', handleTaskUpdated);
    socket.on('task:deleted', handleTaskDeleted);

    return () => {
      leaveProject(project._id);
      socket.off('task:created', handleTaskCreated);
      socket.off('task:updated', handleTaskUpdated);
      socket.off('task:deleted', handleTaskDeleted);
    };
  }, [project?._id, socket]);

  const triggerHighlight = (taskId) => {
    setHighlightedTaskId(taskId);
    setTimeout(() => setHighlightedTaskId(null), 2500);
  };

  // Optimistic Move Task Handler
  const handleMoveTask = async (taskId, newStatus) => {
    const previousTasks = [...tasks];

    // Optimistically update local state immediately
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      await api.patch(`/tasks/${taskId}/move`, { status: newStatus });
    } catch (err) {
      console.error('Failed to move task:', err);
      setTasks(previousTasks); // Revert on failure
    }
  };

  // Create / Update Task Save
  const handleSaveTask = async (taskData, taskId) => {
    if (taskId) {
      const res = await api.patch(`/tasks/${taskId}`, taskData);
      setTasks((prev) => prev.map((t) => (t._id === taskId ? res.data.task : t)));
    } else {
      const res = await api.post(`/tasks/project/${project._id}`, taskData);
      setTasks((prev) => [...prev, res.data.task]);
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId) => {
    await api.delete(`/tasks/${taskId}`);
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
  };

  // Filter Tasks
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.taskKey.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.tags && t.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase())));

    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter;

    return matchesSearch && matchesPriority;
  });

  const columns = project?.columns || [
    { id: 'todo', name: 'To Do', color: '#94a3b8' },
    { id: 'in_progress', name: 'In Progress', color: '#3b82f6' },
    { id: 'review', name: 'In Review', color: '#f59e0b' },
    { id: 'done', name: 'Done', color: '#10b981' },
  ];

  if (!project) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
        <FolderKanban className="w-12 h-12 mb-3 text-slate-600 animate-pulse" />
        <p className="text-sm font-medium">Select or create a project to start collaborating</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden">
      {/* Board Sub-header: Project Title, Presence, Filters & Actions */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/30 flex flex-wrap items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-400 font-mono text-xs font-bold flex items-center justify-center">
                {project.key}
              </span>
              <h2 className="text-base font-extrabold text-slate-100">{project.name}</h2>
            </div>
            {project.description && (
              <p className="text-[11px] text-slate-400 mt-0.5 max-w-md truncate">
                {project.description}
              </p>
            )}
          </div>

          {/* Real-time Presence Avatars */}
          <PresenceBar activeUsers={activeProjectUsers} />
        </div>

        {/* Filters & Actions */}
        <div className="flex items-center gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Filter tasks or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-48 transition"
            />
          </div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Refresh button */}
          <button
            onClick={loadTasks}
            className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition"
            title="Refresh board"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {/* New Task Button */}
          {canEditTasks && (
            <button
              onClick={() => {
                setSelectedTask(null);
                setInitialStatusForModal('todo');
                setIsModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* BullMQ Automation Notification Toast Banner */}
      {automationToast && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs text-amber-300 shadow-xl shadow-amber-500/10 animate-bounce">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span>
              ⚡ <strong>BullMQ Automation Rule Executed:</strong> &quot;{automationToast.ruleName}&quot; updated task{' '}
              <strong>{automationToast.taskKey}</strong>.
            </span>
          </div>
          <button
            onClick={() => setAutomationToast(null)}
            className="text-amber-400 hover:text-amber-200 text-xs font-bold"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Kanban Columns Grid */}
      <div className="flex-1 p-4 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-4 h-full items-stretch min-w-max pb-2">
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              columns={columns}
              tasks={filteredTasks.filter((t) => t.status === column.id)}
              onTaskClick={(task) => {
                setSelectedTask(task);
                setIsModalOpen(true);
              }}
              onAddTask={(status) => {
                setSelectedTask(null);
                setInitialStatusForModal(status);
                setIsModalOpen(true);
              }}
              onMoveTask={handleMoveTask}
              highlightedTaskId={highlightedTaskId}
            />
          ))}
        </div>
      </div>

      {/* Task View / Edit Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTask(null);
        }}
        task={selectedTask}
        initialStatus={initialStatusForModal}
        projectId={project._id}
        members={members}
        columns={columns}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />
    </div>
  );
};

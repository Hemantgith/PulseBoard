import React, { useState } from 'react';
import { Plus, MoreHorizontal } from 'lucide-react';
import { TaskCard } from './TaskCard';
import { useAuth } from '../../context/AuthContext';

export const KanbanColumn = ({
  column,
  columns,
  tasks,
  onTaskClick,
  onAddTask,
  onMoveTask,
  highlightedTaskId,
}) => {
  const { canEditTasks } = useAuth();
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e) => {
    if (!canEditTasks) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    if (!canEditTasks) return;
    e.preventDefault();
    setIsDragOver(false);
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      onMoveTask(taskId, column.id);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`w-80 shrink-0 flex flex-col rounded-2xl bg-slate-900/40 border transition-all duration-200 ${
        isDragOver
          ? 'border-indigo-500 bg-indigo-500/5 ring-2 ring-indigo-500/20'
          : 'border-slate-800/80'
      }`}
    >
      {/* Column Header */}
      <div className="p-3.5 flex items-center justify-between border-b border-slate-800/60">
        <div className="flex items-center gap-2.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: column.color || '#6366f1' }}
          />
          <h3 className="text-xs font-bold text-slate-200 tracking-wide">{column.name}</h3>
          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[11px] font-semibold">
            {tasks.length}
          </span>
        </div>

        {canEditTasks && (
          <button
            onClick={() => onAddTask(column.id)}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-indigo-400 transition"
            title="Add task to this column"
          >
            <Plus className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Task Cards List */}
      <div className="p-2.5 flex-1 overflow-y-auto space-y-2.5 min-h-[150px]">
        {tasks.length === 0 ? (
          <div className="h-32 flex flex-col items-center justify-center border-2 border-dashed border-slate-800/60 rounded-xl text-slate-600 text-xs italic">
            No tasks in this stage
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              columns={columns}
              onTaskClick={onTaskClick}
              onMoveTask={onMoveTask}
              highlighted={highlightedTaskId === task._id}
            />
          ))
        )}
      </div>
    </div>
  );
};

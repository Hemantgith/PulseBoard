import React from 'react';
import { Clock, User, ArrowRight, ArrowLeft, Tag, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PRIORITY_THEMES = {
  urgent: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
  high: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
  medium: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
  low: 'bg-slate-500/10 text-slate-400 border-slate-500/30',
};

export const TaskCard = ({
  task,
  columns,
  onTaskClick,
  onMoveTask,
  highlighted,
}) => {
  const { canEditTasks } = useAuth();

  const currentColumnIndex = columns.findIndex((c) => c.id === task.status);
  const prevColumn = columns[currentColumnIndex - 1];
  const nextColumn = columns[currentColumnIndex + 1];

  const handleDragStart = (e) => {
    if (!canEditTasks) return;
    e.dataTransfer.setData('text/plain', task._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable={canEditTasks}
      onDragStart={handleDragStart}
      onClick={() => onTaskClick(task)}
      className={`group relative bg-slate-900/90 hover:bg-slate-900 border rounded-xl p-3.5 shadow-sm transition-all duration-200 cursor-pointer select-none space-y-3 ${
        highlighted
          ? 'border-indigo-500 shadow-lg shadow-indigo-500/20 ring-2 ring-indigo-500/40 animate-pulse'
          : 'border-slate-800 hover:border-slate-700/80'
      } ${!canEditTasks ? 'cursor-default' : ''}`}
    >
      {/* Top Header: Task Key & Priority */}
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] font-bold text-indigo-400 tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
          {task.taskKey}
        </span>

        <span
          className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${
            PRIORITY_THEMES[task.priority] || PRIORITY_THEMES.medium
          }`}
        >
          {task.priority}
        </span>
      </div>

      {/* Task Title & Description */}
      <div>
        <h4 className="text-xs font-semibold text-slate-100 group-hover:text-indigo-200 transition line-clamp-2">
          {task.title}
        </h4>
        {task.description && (
          <p className="text-[11px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
            {task.description}
          </p>
        )}
      </div>

      {/* Tags */}
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] font-medium text-slate-400 bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700/50"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Footer: Assignee and Move Controls */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
        {/* Assignee Avatar */}
        <div className="flex items-center gap-1.5">
          {task.assigneeId ? (
            <div className="flex items-center gap-1.5" title={`Assigned to ${task.assigneeId.name}`}>
              <img
                src={
                  task.assigneeId.avatar ||
                  `https://api.dicebear.com/7.x/bottts/svg?seed=${task.assigneeId.email}`
                }
                alt={task.assigneeId.name}
                className="w-5 h-5 rounded-full border border-slate-700 object-cover"
              />
              <span className="text-[11px] text-slate-400 font-medium truncate max-w-[80px]">
                {task.assigneeId.name.split(' ')[0]}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1 text-[11px] text-slate-500">
              <User className="w-3.5 h-3.5" />
              <span>Unassigned</span>
            </div>
          )}
        </div>

        {/* Column Quick Navigation Buttons */}
        {canEditTasks && (
          <div
            className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition"
            onClick={(e) => e.stopPropagation()}
          >
            {prevColumn && (
              <button
                onClick={() => onMoveTask(task._id, prevColumn.id)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title={`Move to ${prevColumn.name}`}
              >
                <ArrowLeft className="w-3 h-3" />
              </button>
            )}
            {nextColumn && (
              <button
                onClick={() => onMoveTask(task._id, nextColumn.id)}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                title={`Move to ${nextColumn.name}`}
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

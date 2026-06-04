import { Calendar, User, Pencil, Trash2 } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { StatusBadge, PriorityBadge } from '../ui/Badges';
import { useAuth } from '../../context/AuthContext';

export default function TaskCard({ task, onEdit, onDelete }) {
  const { user } = useAuth();
  const isOverdue = task.due_date && task.status !== 'done' && isPast(parseISO(task.due_date));

  return (
    <div className="card hover:border-surface-hover transition-colors group animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="font-medium text-slate-100 text-sm leading-snug line-clamp-2 flex-1">
          {task.title}
        </h3>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button onClick={() => onEdit(task)}
            className="p-1 rounded hover:bg-surface-border text-slate-500 hover:text-slate-300 transition-colors">
            <Pencil size={13} />
          </button>
          <button onClick={() => onDelete(task)}
            className="p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-xs text-slate-400 mb-3 line-clamp-2 leading-relaxed">{task.description}</p>
      )}

      {/* Badges */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-surface-border">
        <div className="flex items-center gap-1">
          <User size={11} />
          <span className="truncate max-w-[100px]">
            {task.assignee_name || 'Unassigned'}
          </span>
        </div>

        {task.due_date && (
          <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-400' : 'text-slate-500'}`}>
            <Calendar size={11} />
            <span>{format(parseISO(task.due_date), 'MMM d')}</span>
            {isOverdue && <span className="text-red-400">(overdue)</span>}
          </div>
        )}
      </div>

      {/* Team label */}
      {task.team_name && (
        <p className="text-xs text-brand-500/70 mt-2 font-medium"># {task.team_name}</p>
      )}
    </div>
  );
}

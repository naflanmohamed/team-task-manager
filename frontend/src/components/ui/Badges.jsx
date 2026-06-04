export function StatusBadge({ status }) {
  const map = {
    todo:        'bg-slate-700 text-slate-300',
    in_progress: 'bg-blue-500/20 text-blue-400',
    done:        'bg-emerald-500/20 text-emerald-400',
  };
  const labels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
  return (
    <span className={`badge ${map[status] || map.todo}`}>
      {labels[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const map = {
    low:    'bg-slate-700/60 text-slate-400',
    medium: 'bg-amber-500/20 text-amber-400',
    high:   'bg-red-500/20 text-red-400',
  };
  return (
    <span className={`badge ${map[priority] || map.medium}`}>
      {priority?.charAt(0).toUpperCase() + priority?.slice(1)}
    </span>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Filter, X } from 'lucide-react';
import Navbar from '../components/ui/Navbar';
import TaskCard from '../components/tasks/TaskCard';
import TaskFormModal from '../components/tasks/TaskFormModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import api from '../utils/api';

const STATUSES   = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

export default function TasksPage() {
  const [tasks, setTasks]   = useState([]);
  const [teams, setTeams]   = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search,     setSearch]     = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');

  // Derived: unique assignees from loaded tasks
  const assignees = [...new Map(
    tasks.filter(t => t.assignee_id).map(t => [t.assignee_id, { id: t.assignee_id, name: t.assignee_name }])
  ).values()];

  // Modals
  const [showTaskForm, setShowTaskForm]   = useState(false);
  const [editTask,     setEditTask]       = useState(null);
  const [deleteTarget, setDeleteTarget]   = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchTasks = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (teamFilter)     params.set('team_id',     teamFilter);
    if (assigneeFilter) params.set('assignee_id', assigneeFilter);
    if (statusFilter)   params.set('status',      statusFilter);
    if (priorityFilter) params.set('priority',    priorityFilter);
    if (search)         params.set('search',      search);

    api.get(`/tasks?${params.toString()}`)
      .then(({ data }) => setTasks(data.tasks))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [teamFilter, assigneeFilter, statusFilter, priorityFilter, search]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useEffect(() => {
    api.get('/teams').then(({ data }) => setTeams(data.teams)).catch(() => {});
  }, []);

  function clearFilters() {
    setSearch('');
    setTeamFilter('');
    setStatusFilter('');
    setPriorityFilter('');
    setAssigneeFilter('');
  }

  const hasFilters = search || teamFilter || statusFilter || priorityFilter || assigneeFilter;

  function handleTaskSaved(savedTask) {
    setTasks((prev) => {
      const idx = prev.findIndex(t => t.id === savedTask.id);
      return idx >= 0 ? prev.map(t => t.id === savedTask.id ? savedTask : t) : [savedTask, ...prev];
    });
    setShowTaskForm(false);
    setEditTask(null);
  }

  async function handleDeleteTask() {
    setDeleteLoading(true);
    try {
      await api.delete(`/tasks/${deleteTarget.id}`);
      setTasks(prev => prev.filter(t => t.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  // Group tasks by status for kanban-style display
  const grouped = {
    todo:        tasks.filter(t => t.status === 'todo'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    done:        tasks.filter(t => t.status === 'done'),
  };

  const columnLabels = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };
  const columnColors = {
    todo:        'text-slate-400 border-slate-700',
    in_progress: 'text-blue-400 border-blue-900',
    done:        'text-emerald-400 border-emerald-900',
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold text-slate-100">All Tasks</h1>
            <p className="text-slate-400 text-sm mt-1">{tasks.length} task{tasks.length !== 1 ? 's' : ''} found</p>
          </div>
          <button
            onClick={() => setShowTaskForm(true)}
            className="btn-primary"
            disabled={teams.length === 0}
          >
            <Plus size={14} /> New Task
          </button>
        </div>

        {/* Filters bar */}
        <div className="card mb-6 space-y-3">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks by title or description…"
              className="input pl-9"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                <X size={13} />
              </button>
            )}
          </div>

          {/* Filter selects */}
          <div className="flex flex-wrap gap-2 items-center">
            <Filter size={13} className="text-slate-500 shrink-0" />

            <select value={teamFilter} onChange={e => setTeamFilter(e.target.value)}
              className="input w-auto text-xs py-1.5">
              <option value="">All Teams</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>

            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="input w-auto text-xs py-1.5">
              <option value="">All Statuses</option>
              {STATUSES.map(s => (
                <option key={s} value={s}>
                  {s === 'todo' ? 'To Do' : s === 'in_progress' ? 'In Progress' : 'Done'}
                </option>
              ))}
            </select>

            <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}
              className="input w-auto text-xs py-1.5">
              <option value="">All Priorities</option>
              {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>

            <select value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}
              className="input w-auto text-xs py-1.5">
              <option value="">All Assignees</option>
              {assignees.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>

            {hasFilters && (
              <button onClick={clearFilters}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-red-400 transition-colors px-2 py-1.5 rounded hover:bg-red-500/10">
                <X size={11} /> Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Kanban columns */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="space-y-3">
                <div className="h-6 w-24 rounded bg-surface-hover animate-pulse" />
                {[...Array(2)].map((_, j) => (
                  <div key={j} className="card h-32 animate-pulse bg-surface-hover" />
                ))}
              </div>
            ))}
          </div>
        ) : tasks.length === 0 ? (
          <div className="card text-center py-16 text-slate-500">
            <Search size={36} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No tasks found</p>
            <p className="text-sm mt-1">
              {hasFilters ? 'Try adjusting your filters.' : 'Create your first task to get started.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STATUSES.map(status => (
              <div key={status}>
                <div className={`flex items-center gap-2 mb-3 pb-2 border-b ${columnColors[status]}`}>
                  <h3 className={`text-sm font-semibold ${columnColors[status].split(' ')[0]}`}>
                    {columnLabels[status]}
                  </h3>
                  <span className="text-xs bg-surface-hover text-slate-500 rounded-full px-2 py-0.5">
                    {grouped[status].length}
                  </span>
                </div>
                <div className="space-y-3">
                  {grouped[status].length === 0 ? (
                    <p className="text-xs text-slate-600 text-center py-6 border border-dashed border-surface-border rounded-lg">
                      No tasks
                    </p>
                  ) : (
                    grouped[status].map(task => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onEdit={t => { setEditTask(t); setShowTaskForm(true); }}
                        onDelete={t => setDeleteTarget(t)}
                      />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showTaskForm && (
        <TaskFormModal
          task={editTask}
          teams={teams}
          onSave={handleTaskSaved}
          onClose={() => { setShowTaskForm(false); setEditTask(null); }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Delete Task"
          message={`Are you sure you want to delete "${deleteTarget.title}"? This cannot be undone.`}
          onConfirm={handleDeleteTask}
          onClose={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}

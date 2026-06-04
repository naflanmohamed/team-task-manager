import { useState, useEffect, useCallback } from 'react';
import { Plus, Bell, Users, CheckSquare, Clock } from 'lucide-react';
import Navbar from '../components/ui/Navbar';
import TeamCard from '../components/teams/TeamCard';
import TeamFormModal from '../components/teams/TeamFormModal';
import TaskCard from '../components/tasks/TaskCard';
import TaskFormModal from '../components/tasks/TaskFormModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user }           = useAuth();
  const [teams, setTeams]  = useState([]);
  const [tasks, setTasks]  = useState([]);
  const [dueSoon, setDueSoon] = useState([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);

  // Modal states
  const [showTeamForm, setShowTeamForm]   = useState(false);
  const [showTaskForm, setShowTaskForm]   = useState(false);
  const [editTask, setEditTask]           = useState(null);
  const [deleteTarget, setDeleteTarget]   = useState(null); // { type, item }
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchTeams = useCallback(() => {
    setLoadingTeams(true);
    api.get('/teams')
      .then(({ data }) => setTeams(data.teams))
      .catch(console.error)
      .finally(() => setLoadingTeams(false));
  }, []);

  const fetchTasks = useCallback(() => {
    setLoadingTasks(true);
    api.get('/tasks')
      .then(({ data }) => setTasks(data.tasks))
      .catch(console.error)
      .finally(() => setLoadingTasks(false));
  }, []);

  const fetchDueSoon = useCallback(() => {
    api.get('/tasks/due-soon')
      .then(({ data }) => setDueSoon(data.tasks))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchTeams();
    fetchTasks();
    fetchDueSoon();
  }, [fetchTeams, fetchTasks, fetchDueSoon]);

  // Stats
  const stats = [
    { label: 'Teams',       value: teams.length,                           icon: Users,        color: 'text-brand-400' },
    { label: 'Total Tasks', value: tasks.length,                           icon: CheckSquare,  color: 'text-emerald-400' },
    { label: 'In Progress', value: tasks.filter(t => t.status === 'in_progress').length, icon: Clock, color: 'text-amber-400' },
    { label: 'Due Soon',    value: dueSoon.length,                         icon: Bell,         color: 'text-red-400' },
  ];

  async function handleDeleteTeam() {
    setDeleteLoading(true);
    try {
      await api.delete(`/teams/${deleteTarget.item.id}`);
      setTeams((prev) => prev.filter((t) => t.id !== deleteTarget.item.id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  async function handleDeleteTask() {
    setDeleteLoading(true);
    try {
      await api.delete(`/tasks/${deleteTarget.item.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.item.id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  function handleTaskSaved(savedTask) {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === savedTask.id);
      return idx >= 0 ? prev.map((t) => (t.id === savedTask.id ? savedTask : t)) : [savedTask, ...prev];
    });
    setShowTaskForm(false);
    setEditTask(null);
    fetchDueSoon();
  }

  const recentTasks = tasks.slice(0, 6);

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {/* Welcome */}
        <div>
          <h1 className="text-2xl font-semibold text-slate-100">
            Good day, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-slate-400 text-sm mt-1">Here's what's happening across your teams.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="card flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg bg-surface-hover flex items-center justify-center ${color}`}>
                <Icon size={16} />
              </div>
              <div>
                <p className="text-2xl font-bold text-slate-100">{value}</p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Due Soon alert */}
        {dueSoon.length > 0 && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 animate-fade-in">
            <Bell size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-300">
                {dueSoon.length} task{dueSoon.length > 1 ? 's' : ''} due within 3 days
              </p>
              <ul className="text-xs text-amber-400/70 mt-1 space-y-0.5">
                {dueSoon.map((t) => (
                  <li key={t.id}>• {t.title} — {t.team_name}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Teams section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-100">Your Teams</h2>
            <button onClick={() => setShowTeamForm(true)} className="btn-primary">
              <Plus size={14} /> New Team
            </button>
          </div>

          {loadingTeams ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card h-24 animate-pulse bg-surface-hover" />
              ))}
            </div>
          ) : teams.length === 0 ? (
            <div className="card text-center py-10 text-slate-500">
              <Users size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No teams yet. Create one to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {teams.map((team) => (
                <TeamCard
                  key={team.id}
                  team={team}
                  onDelete={(t) => setDeleteTarget({ type: 'team', item: t })}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recent tasks */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-100">Recent Tasks</h2>
            <button
              onClick={() => setShowTaskForm(true)}
              className="btn-primary"
              disabled={teams.length === 0}
            >
              <Plus size={14} /> New Task
            </button>
          </div>

          {loadingTasks ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="card h-36 animate-pulse bg-surface-hover" />
              ))}
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="card text-center py-10 text-slate-500">
              <CheckSquare size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No tasks yet. Create one above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={(t) => { setEditTask(t); setShowTaskForm(true); }}
                  onDelete={(t) => setDeleteTarget({ type: 'task', item: t })}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modals */}
      {showTeamForm && (
        <TeamFormModal
          onSave={(team) => { setTeams((prev) => [team, ...prev]); setShowTeamForm(false); }}
          onClose={() => setShowTeamForm(false)}
        />
      )}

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
          title={`Delete ${deleteTarget.type === 'team' ? 'Team' : 'Task'}`}
          message={
            deleteTarget.type === 'team'
              ? `Are you sure you want to delete "${deleteTarget.item.name}"? All tasks in this team will also be deleted.`
              : `Are you sure you want to delete "${deleteTarget.item.title}"?`
          }
          onConfirm={deleteTarget.type === 'team' ? handleDeleteTeam : handleDeleteTask}
          onClose={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}

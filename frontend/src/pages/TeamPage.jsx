import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Plus, UserPlus, Trash2, Crown, Users, CheckSquare, Shield
} from 'lucide-react';
import Navbar from '../components/ui/Navbar';
import TaskCard from '../components/tasks/TaskCard';
import TaskFormModal from '../components/tasks/TaskFormModal';
import AddMemberModal from '../components/teams/AddMemberModal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { StatusBadge } from '../components/ui/Badges';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';

export default function TeamPage() {
  const { id }     = useParams();
  const navigate   = useNavigate();
  const { user }   = useAuth();

  const [team,    setTeam]    = useState(null);
  const [tasks,   setTasks]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [taskLoading, setTaskLoading] = useState(true);
  const [error,   setError]   = useState('');

  // Modal states
  const [showTaskForm,   setShowTaskForm]   = useState(false);
  const [editTask,       setEditTask]       = useState(null);
  const [showAddMember,  setShowAddMember]  = useState(false);
  const [deleteTarget,   setDeleteTarget]   = useState(null); // { type:'task'|'member', item }
  const [deleteLoading,  setDeleteLoading]  = useState(false);

  const fetchTeam = useCallback(() => {
    setLoading(true);
    api.get(`/teams/${id}`)
      .then(({ data }) => setTeam(data.team))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const fetchTasks = useCallback(() => {
    setTaskLoading(true);
    api.get(`/tasks?team_id=${id}`)
      .then(({ data }) => setTasks(data.tasks))
      .catch(console.error)
      .finally(() => setTaskLoading(false));
  }, [id]);

  useEffect(() => { fetchTeam(); fetchTasks(); }, [fetchTeam, fetchTasks]);

  const isAdmin   = team?.currentUserRole === 'admin';
  const isCreator = team?.creator_id === user?.id;

  function handleTaskSaved(savedTask) {
    setTasks(prev => {
      const idx = prev.findIndex(t => t.id === savedTask.id);
      return idx >= 0 ? prev.map(t => t.id === savedTask.id ? savedTask : t) : [savedTask, ...prev];
    });
    setShowTaskForm(false);
    setEditTask(null);
  }

  async function handleDelete() {
    setDeleteLoading(true);
    try {
      if (deleteTarget.type === 'task') {
        await api.delete(`/tasks/${deleteTarget.item.id}`);
        setTasks(prev => prev.filter(t => t.id !== deleteTarget.item.id));
      } else if (deleteTarget.type === 'member') {
        await api.delete(`/teams/${id}/members/${deleteTarget.item.id}`);
        setTeam(prev => ({ ...prev, members: prev.members.filter(m => m.id !== deleteTarget.item.id) }));
      }
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setDeleteLoading(false);
    }
  }

  // Task stats
  const statuses = ['todo', 'in_progress', 'done'];
  const taskStats = statuses.map(s => ({ status: s, count: tasks.filter(t => t.status === s).length }));

  if (loading) return (
    <div className="min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  if (error) return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 text-center">
        <p className="text-red-400 mb-4">{error}</p>
        <button onClick={() => navigate('/')} className="btn-secondary">
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Back */}
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors">
          <ArrowLeft size={14} /> Back to Dashboard
        </Link>

        {/* Team header */}
        <div className="card">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-semibold text-slate-100 truncate">{team?.name}</h1>
                {isAdmin && (
                  <span className="badge bg-brand-600/20 text-brand-400">
                    <Shield size={10} className="mr-1" />Admin
                  </span>
                )}
              </div>
              {team?.description && (
                <p className="text-sm text-slate-400 mb-3">{team.description}</p>
              )}
              <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Crown size={11} className="text-amber-400" />
                  Created by {team?.creator_name}
                </span>
                <span className="flex items-center gap-1">
                  <Users size={11} /> {team?.members?.length} members
                </span>
                <span className="flex items-center gap-1">
                  <CheckSquare size={11} /> {tasks.length} tasks
                </span>
              </div>
            </div>
            {/* Task progress bars */}
            <div className="hidden sm:flex gap-3">
              {taskStats.map(({ status, count }) => (
                <div key={status} className="text-center">
                  <p className="text-lg font-bold text-slate-100">{count}</p>
                  <StatusBadge status={status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Members panel */}
          <div className="lg:col-span-1">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-100 text-sm">Members</h2>
                {isAdmin && (
                  <button onClick={() => setShowAddMember(true)} className="btn-primary py-1 text-xs">
                    <UserPlus size={12} /> Add
                  </button>
                )}
              </div>

              <div className="space-y-2">
                {team?.members?.map(member => (
                  <div key={member.id} className="flex items-center justify-between gap-2 py-2 border-b border-surface-border last:border-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-brand-600/20 text-brand-400 flex items-center justify-center text-xs font-semibold shrink-0">
                        {member.name[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-200 truncate">{member.name}</p>
                        <p className="text-xs text-slate-500 truncate">{member.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={`badge text-xs ${member.role === 'admin' ? 'bg-brand-600/20 text-brand-400' : 'bg-slate-700 text-slate-400'}`}>
                        {member.role}
                      </span>
                      {isAdmin && member.id !== user?.id && (
                        <button
                          onClick={() => setDeleteTarget({ type: 'member', item: member })}
                          className="p-1 rounded hover:bg-red-500/20 text-slate-600 hover:text-red-400 transition-colors"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tasks panel */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-100 text-sm">Team Tasks</h2>
              <button onClick={() => setShowTaskForm(true)} className="btn-primary py-1 text-xs">
                <Plus size={12} /> New Task
              </button>
            </div>

            {taskLoading ? (
              <div className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="card h-24 animate-pulse bg-surface-hover" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <div className="card text-center py-10 text-slate-500">
                <CheckSquare size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No tasks yet for this team.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tasks.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={t => { setEditTask(t); setShowTaskForm(true); }}
                    onDelete={t => setDeleteTarget({ type: 'task', item: t })}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {showTaskForm && (
        <TaskFormModal
          task={editTask}
          teams={[team]}
          onSave={handleTaskSaved}
          onClose={() => { setShowTaskForm(false); setEditTask(null); }}
        />
      )}

      {showAddMember && (
        <AddMemberModal
          teamId={id}
          onSave={member => {
            setTeam(prev => ({ ...prev, members: [...prev.members, member] }));
            setShowAddMember(false);
          }}
          onClose={() => setShowAddMember(false)}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title={deleteTarget.type === 'task' ? 'Delete Task' : 'Remove Member'}
          message={
            deleteTarget.type === 'task'
              ? `Delete "${deleteTarget.item.title}"? This cannot be undone.`
              : `Remove ${deleteTarget.item.name} from this team?`
          }
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </div>
  );
}

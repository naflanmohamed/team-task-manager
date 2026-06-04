import { useState, useEffect } from 'react';
import Modal from '../ui/Modal';
import api from '../../utils/api';

const STATUSES   = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

export default function TaskFormModal({ task, teams, onSave, onClose }) {
  const isEdit = !!task;

  const [form, setForm] = useState({
    title:       task?.title       || '',
    description: task?.description || '',
    status:      task?.status      || 'todo',
    priority:    task?.priority    || 'medium',
    team_id:     task?.team_id     || (teams[0]?.id ?? ''),
    assignee_id: task?.assignee_id || '',
    due_date:    task?.due_date    ? task.due_date.slice(0, 10) : '',
  });
  const [members, setMembers]  = useState([]);
  const [loading, setLoading]  = useState(false);
  const [error, setError]      = useState('');

  // Load team members when team changes
  useEffect(() => {
    if (!form.team_id) return;
    api.get(`/teams/${form.team_id}`)
      .then(({ data }) => setMembers(data.team.members || []))
      .catch(() => setMembers([]));
  }, [form.team_id]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (name === 'team_id') setForm((f) => ({ ...f, team_id: value, assignee_id: '' }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        ...form,
        team_id:     parseInt(form.team_id),
        assignee_id: form.assignee_id ? parseInt(form.assignee_id) : null,
        due_date:    form.due_date || null,
      };

      let data;
      if (isEdit) {
        ({ data } = await api.put(`/tasks/${task.id}`, payload));
      } else {
        ({ data } = await api.post('/tasks', payload));
      }
      onSave(data.task);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Edit Task' : 'New Task'} onClose={onClose}>
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div>
          <label className="label">Title *</label>
          <input name="title" value={form.title} onChange={handleChange}
            className="input" placeholder="Task title" required />
        </div>

        {/* Description */}
        <div>
          <label className="label">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange}
            className="input resize-none" rows={3} placeholder="Optional details…" />
        </div>

        {/* Team */}
        <div>
          <label className="label">Team *</label>
          <select name="team_id" value={form.team_id} onChange={handleChange}
            className="input" required disabled={isEdit}>
            <option value="">Select team…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>

        {/* Status + Priority */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Status</label>
            <select name="status" value={form.status} onChange={handleChange} className="input">
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'todo' ? 'To Do' : s === 'in_progress' ? 'In Progress' : 'Done'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange} className="input">
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Assignee + Due date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Assignee</label>
            <select name="assignee_id" value={form.assignee_id} onChange={handleChange} className="input">
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Due Date</label>
            <input name="due_date" type="date" value={form.due_date} onChange={handleChange} className="input" />
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : isEdit ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

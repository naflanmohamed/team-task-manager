import { useState } from 'react';
import Modal from '../ui/Modal';
import api from '../../utils/api';

export default function TeamFormModal({ onSave, onClose }) {
  const [form, setForm]   = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/teams', form);
      onSave(data.team);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Create Team" onClose={onClose} size="sm">
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Team Name *</label>
          <input name="name" value={form.name} onChange={handleChange}
            className="input" placeholder="e.g. Design Team" required />
        </div>
        <div>
          <label className="label">Description</label>
          <textarea name="description" value={form.description} onChange={handleChange}
            className="input resize-none" rows={3} placeholder="What does this team work on?" />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : 'Create Team'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

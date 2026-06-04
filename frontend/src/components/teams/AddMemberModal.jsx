import { useState } from 'react';
import Modal from '../ui/Modal';
import api from '../../utils/api';

export default function AddMemberModal({ teamId, onSave, onClose }) {
  const [form, setForm]       = useState({ email: '', role: 'member' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post(`/teams/${teamId}/members`, form);
      onSave(data.member);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="Add Member" onClose={onClose} size="sm">
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="label">Member Email *</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={(e) => { setForm((f) => ({ ...f, email: e.target.value })); setError(''); }}
            className="input"
            placeholder="colleague@example.com"
            required
          />
          <p className="text-xs text-slate-500 mt-1">The user must already have an account.</p>
        </div>
        <div>
          <label className="label">Role</label>
          <select
            name="role"
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            className="input"
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading
              ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

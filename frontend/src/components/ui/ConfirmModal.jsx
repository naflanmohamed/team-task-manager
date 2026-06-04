import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({ title, message, onConfirm, onClose, loading }) {
  return (
    <Modal title={title} onClose={onClose} size="sm">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-9 h-9 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
          <AlertTriangle size={16} className="text-red-400" />
        </div>
        <p className="text-sm text-slate-300 leading-relaxed">{message}</p>
      </div>
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="btn-secondary" disabled={loading}>Cancel</button>
        <button onClick={onConfirm} className="btn-danger" disabled={loading}>
          {loading
            ? <span className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
            : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

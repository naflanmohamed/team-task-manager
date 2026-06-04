import { Link } from 'react-router-dom';
import { Users, ChevronRight, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function TeamCard({ team, onDelete }) {
  const { user } = useAuth();
  const isCreator = team.creator_id === user?.id;

  return (
    <div className="card hover:border-brand-500/30 transition-colors group relative">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <Link to={`/teams/${team.id}`} className="block">
            <h3 className="font-semibold text-slate-100 text-sm mb-1 group-hover:text-brand-400 transition-colors truncate">
              {team.name}
            </h3>
          </Link>
          {team.description && (
            <p className="text-xs text-slate-400 line-clamp-2 mb-3">{team.description}</p>
          )}
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Users size={11} />
            <span>{team.member_count} member{team.member_count !== 1 ? 's' : ''}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {isCreator && (
            <button
              onClick={(e) => { e.stopPropagation(); onDelete(team); }}
              className="p-1.5 rounded hover:bg-red-500/20 text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
            >
              <Trash2 size={13} />
            </button>
          )}
          <Link to={`/teams/${team.id}`}
            className="p-1.5 rounded hover:bg-surface-hover text-slate-500 hover:text-slate-300 transition-colors">
            <ChevronRight size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}

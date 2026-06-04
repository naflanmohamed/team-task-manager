import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Layers, LayoutDashboard, CheckSquare, LogOut, ChevronDown } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, logout }   = useAuth();
  const location           = useLocation();
  const [open, setOpen]    = useState(false);

  const nav = [
    { to: '/',      label: 'Dashboard', icon: LayoutDashboard },
    { to: '/tasks', label: 'All Tasks', icon: CheckSquare },
  ];

  return (
    <nav className="sticky top-0 z-40 bg-surface/80 backdrop-blur border-b border-surface-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center h-14 gap-6">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
            <Layers size={14} className="text-white" />
          </div>
          <span className="font-semibold text-slate-100 text-sm tracking-tight">TaskFlow</span>
        </Link>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {nav.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand-600/20 text-brand-400'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-surface-hover'
                }`}
              >
                <Icon size={14} />
                {label}
              </Link>
            );
          })}
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-surface-hover transition-colors text-sm text-slate-300"
          >
            <div className="w-6 h-6 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-semibold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <span className="hidden sm:block max-w-[120px] truncate">{user?.name}</span>
            <ChevronDown size={13} className="text-slate-500" />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-1 w-48 card py-1 shadow-xl z-50 animate-fade-in">
              <div className="px-3 py-2 border-b border-surface-border mb-1">
                <p className="text-xs font-medium text-slate-300 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => { logout(); setOpen(false); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors rounded"
              >
                <LogOut size={13} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

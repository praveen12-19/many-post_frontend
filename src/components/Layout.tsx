import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  LayoutDashboard,
  Upload,
  FileText,
  ListOrdered,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/upload', label: 'Upload', icon: Upload },
  { to: '/drafts', label: 'Drafts', icon: FileText },
  { to: '/queue', label: 'Queue', icon: ListOrdered },
  { to: '/posts', label: 'Posts', icon: Share2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC = () => {
  const { username, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const navLinks = (onSelect?: () => void) => (
    <nav className="flex flex-col gap-1 p-3">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={onSelect}
          className={({ isActive }) =>
            `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
              isActive
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
            }`
          }
        >
          <Icon className="w-4 h-4 shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const accountFooter = (
    <div className="flex items-center justify-between px-4 py-3.5 border-t border-slate-800/80">
      <div className="min-w-0">
        <p className="text-[11px] text-slate-500 uppercase tracking-wider">Account</p>
        <p className="text-sm font-medium text-slate-200 truncate">{username || 'admin'}</p>
      </div>
      <button
        onClick={handleLogout}
        title="Sign out"
        aria-label="Sign out"
        className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Mobile Top Bar */}
      <header className="md:hidden flex items-center justify-between px-3 py-3 bg-slate-950 text-slate-100 border-b border-slate-800/80 sticky top-0 z-30">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-900 rounded-lg transition"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="text-base font-semibold tracking-tight text-white">Many Post</span>
          <span className="text-[11px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
            Nexora
          </span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 text-slate-400 hover:text-white rounded-lg"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-slate-950 text-slate-100 flex flex-col justify-between h-full shadow-2xl">
            <div>
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-white">Many Post</span>
                  <span className="text-[11px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                    Nexora
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {navLinks(() => setMenuOpen(false))}
            </div>
            {accountFooter}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 bg-slate-950 text-slate-100 flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2 px-4 py-4 border-b border-slate-800/80">
            <span className="text-lg font-semibold tracking-tight text-white">Many Post</span>
            <span className="text-[11px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
              Nexora
            </span>
          </div>
          {navLinks()}
        </div>
        {accountFooter}
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
};

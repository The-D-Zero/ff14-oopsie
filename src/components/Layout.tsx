import { Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import { PenSquare, Users, Swords, Settings, FileText } from 'lucide-react';
import { useAppStore } from '../store';

export default function Layout() {
  const location = useLocation();
  const { bossProfiles, teams } = useAppStore();

  // Onboarding intercept
  if (bossProfiles.length === 0 || teams.length === 0) {
    if (location.pathname !== '/setup') {
      return <Navigate to="/setup" replace />;
    }
  }

  // If in setup, hide regular navigation
  if (location.pathname === '/setup') {
    return (
      <div className="min-h-screen flex flex-col bg-slate-900 text-slate-50">
        <main className="flex-1 flex items-center justify-center p-4">
          <Outlet />
        </main>
      </div>
    );
  }

  const navItems = [
    { path: '/', name: '犯错记录', icon: <PenSquare size={20} /> },
    { path: '/teams', name: '队伍管理', icon: <Users size={20} /> },
    { path: '/bosses', name: '副本管理', icon: <Swords size={20} /> },
    { path: '/logs', name: '记录明细', icon: <FileText size={20} /> },
    { path: '/settings', name: '系统设置', icon: <Settings size={20} /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-50">
      <header className="bg-slate-800 border-b border-slate-700 shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-lg tracking-wide text-blue-400">
            <span className="bg-blue-500/20 p-1.5 rounded-md">
              <PenSquare size={18} className="text-blue-400" />
            </span>
            FF14 Oopsie
          </div>
          <nav className="flex gap-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="hidden sm:inline">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex flex-col">
        <Outlet />
      </main>
    </div>
  );
}

import { NavLink, Outlet, Navigate } from 'react-router-dom';
import { useCurrentUser } from '../context/CurrentUserContext';

const navItems = [
  { to: '/', label: 'Početna', end: true },
  { to: '/dashboard', label: 'Dashboard', end: false },
  { to: '/reports/monthly', label: 'Mesečni izveštaj', end: false },
];

export function Layout() {
  const { user, loading, signOut } = useCurrentUser();

  if (loading) {
    return <div className="flex h-screen items-center justify-center text-slate-400">Učitavanje...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-8">
            <span className="text-lg font-bold text-brand-700">Milšped ITK</span>
            <nav className="flex gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-1.5 text-sm font-medium ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <div className="text-right">
              <div className="font-medium text-slate-800">{user.name}</div>
              <div className="text-xs text-slate-400">{user.role}</div>
            </div>
            <button
              onClick={signOut}
              className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              Odjava
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

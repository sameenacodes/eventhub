import { NavLink, Outlet } from 'react-router-dom';
import { LogOut, Ticket, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-ink'}`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <NavLink to="/" className="flex items-center gap-2 text-lg font-extrabold text-indigo-700"><Ticket aria-hidden /> EventHub</NavLink>
          <div className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            <NavLink to="/" end className={linkClass}>Events</NavLink>
            <NavLink to="/bookings" className={linkClass}>My bookings</NavLink>
            {user.role === 'ADMIN' && (
              <>
                <NavLink to="/admin" end className={linkClass}>Dashboard</NavLink>
                <NavLink to="/admin/events" className={linkClass}>Manage events</NavLink>
              </>
            )}
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="flex items-center gap-1 text-sm" title={user.email}><UserRound size={16} aria-hidden /> {user.name}</span>
            <button className="btn-secondary" onClick={logout}><LogOut size={16} aria-hidden /> Log out</button>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8"><Outlet /></main>
    </>
  );
}

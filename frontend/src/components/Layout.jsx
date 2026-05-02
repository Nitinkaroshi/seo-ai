import { Outlet, NavLink, Link, useNavigate } from 'react-router-dom';
import { Auth } from '../lib/api';

export default function Layout() {
  const navigate = useNavigate();
  const authed = Auth.isAuthed();

  const linkBase = 'px-3 py-1.5 rounded-md text-sm font-medium';
  const active = ({ isActive }) =>
    `${linkBase} ${isActive ? 'bg-indigo-100 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/projects" className="font-semibold text-slate-900">SEO-AI</Link>
          <nav className="flex items-center gap-1">
            <NavLink to="/projects" className={active}>Projects</NavLink>
            <NavLink to="/projects/new" className={active}>New</NavLink>
            <NavLink to="/billing" className={active}>Billing</NavLink>
            {authed && (
              <button
                onClick={() => { Auth.logout(); navigate('/login'); }}
                className="btn-ghost"
              >
                Logout
              </button>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

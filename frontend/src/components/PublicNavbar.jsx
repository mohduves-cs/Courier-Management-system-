import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'agent'
      ? '/agent/dashboard'
      : '/customer/dashboard';

  const navLinkClass = (path) =>
    `text-sm transition-colors ${
      location.pathname === path
        ? 'text-navy-900 font-semibold'
        : 'text-slate-500 hover:text-navy-900 font-medium'
    }`;

  return (
    <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="h-2.5 w-2.5 rounded-sm bg-navy-900 group-hover:bg-sky-600 transition-colors" />
          <span className="text-base font-bold tracking-tight text-navy-900">COURIERFLOW</span>
          <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest text-slate-400 border-l border-slate-200 pl-2.5">
            IN-LOGISTICS
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <Link to="/" className={navLinkClass('/')}>
            Dispatch
          </Link>
          <Link to="/track" className={navLinkClass('/track')}>
            Track Waybill
          </Link>
          {user ? (
            <Link
              to={dashboardPath}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
            >
              Portal
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 hover:text-navy-900 hover:bg-slate-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-md bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition-colors"
              >
                Open Account
              </Link>
            </div>
          )}
        </nav>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          <Link to="/" onClick={() => setOpen(false)} className="block text-sm font-medium text-slate-700 py-1.5">
            Dispatch
          </Link>
          <Link to="/track" onClick={() => setOpen(false)} className="block text-sm font-medium text-slate-700 py-1.5">
            Track Waybill
          </Link>
          {user ? (
            <Link
              to={dashboardPath}
              onClick={() => setOpen(false)}
              className="block text-center px-4 py-2 rounded-md bg-navy-900 text-white text-xs font-semibold"
            >
              Go to Portal
            </Link>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-md border border-slate-300 text-slate-700 text-xs font-semibold"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-md bg-navy-900 text-white text-xs font-semibold"
              >
                Open Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

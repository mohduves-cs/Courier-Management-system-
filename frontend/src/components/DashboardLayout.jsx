import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Truck,
  Users,
  Building2,
  UserCheck,
  CreditCard,
  BarChart3,
  PlusCircle,
  Package,
  History,
  Search,
  UserCircle,
  ClipboardCheck,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ROLE_MENUS = {
  admin: [
    { label: 'Overview', path: '/admin/dashboard', icon: LayoutDashboard },
    { label: 'Couriers', path: '/admin/couriers', icon: Package },
    { label: 'Customers', path: '/admin/customers', icon: Users },
    { label: 'Branches', path: '/admin/branches', icon: Building2 },
    { label: 'Delivery Agents', path: '/admin/agents', icon: UserCheck },
    { label: 'Payments & Rates', path: '/admin/payments', icon: CreditCard },
    { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
  ],
  customer: [
    { label: 'Overview', path: '/customer/dashboard', icon: LayoutDashboard },
    { label: 'Book Courier', path: '/customer/book', icon: PlusCircle },
    { label: 'My Bookings', path: '/customer/bookings', icon: Package },
    { label: 'Track Waybill', path: '/customer/track', icon: Search },
    { label: 'Profile', path: '/customer/profile', icon: UserCircle },
  ],
  agent: [
    { label: 'Overview', path: '/agent/dashboard', icon: LayoutDashboard },
    { label: 'Assigned Queue', path: '/agent/deliveries', icon: Truck },
    { label: 'Update Status', path: '/agent/update-status', icon: ClipboardCheck },
    { label: 'Delivery History', path: '/agent/history', icon: History },
  ],
};

export function DashboardLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menu = ROLE_MENUS[user?.role] || [];
  const roleLabel =
    user?.role === 'admin'
      ? 'ADMIN CONSOLE'
      : user?.role === 'agent'
      ? 'AGENT DISPATCH'
      : 'CUSTOMER DESK';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-white border-r border-navy-800">
      <div className="h-14 px-5 flex items-center justify-between border-b border-navy-800">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
          <div>
            <div className="font-bold text-sm tracking-tight leading-none">COURIERFLOW</div>
            <div className="text-[10px] font-mono tracking-widest text-navy-300 mt-1">{roleLabel}</div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden text-navy-300 hover:text-white"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 py-4 space-y-0.5 overflow-y-auto">
        {menu.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-5 py-2.5 text-xs font-medium transition-colors border-l-2 ${
                active
                  ? 'border-sky-400 bg-white/10 text-white font-semibold'
                  : 'border-transparent text-navy-200 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-85" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-navy-800 bg-navy-950/40">
        <div className="mb-3">
          <p className="text-xs font-semibold text-white truncate">{user?.full_name}</p>
          <p className="text-[11px] font-mono text-navy-300 truncate">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-md border border-navy-700 hover:bg-navy-800 text-xs font-medium text-navy-100 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-60 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 font-mono uppercase">
              <span className="hidden sm:inline">{user?.role}</span>
              <span className="hidden sm:inline">/</span>
              <h1 className="text-sm sm:text-base font-sans font-bold normal-case text-navy-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/track"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-navy-900 px-2.5 py-1 rounded border border-slate-200 bg-slate-50"
            >
              Public Tracker
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono uppercase bg-navy-50 text-navy-800 border border-navy-200">
              {user?.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

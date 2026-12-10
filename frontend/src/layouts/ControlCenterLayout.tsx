import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Factory,
  FileSpreadsheet,
  Lightbulb,
  LogOut,
  Search,
  Settings,
  ShieldAlert,
  Ship,
  ShoppingCart,
} from 'lucide-react';
import { SupplyGuardLogo } from '../components/SupplyGuardLogo';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import type { NotificationItem } from '../types';

export interface WorkspaceOutletContext {
  globalSearch: string;
  dateRangeDays: number | 'all';
}

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: Activity, end: true },
  { to: '/app/suppliers', label: 'Supplier Intelligence', icon: Factory },
  { to: '/app/orders', label: 'Purchase Orders', icon: ShoppingCart },
  { to: '/app/shipments', label: 'Shipment Monitor', icon: Ship },
  { to: '/app/risk', label: 'Risk Analysis', icon: ShieldAlert },
  { to: '/app/inventory', label: 'Inventory', icon: Boxes },
  { to: '/app/predictions', label: 'Predictions', icon: Cpu },
  { to: '/app/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/app/reports', label: 'Reports', icon: BarChart3 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
];

export const ControlCenterLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [expanded, setExpanded] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');
  const [dateRangeDays, setDateRangeDays] = useState<number | 'all'>('all');
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Procurement, Supplier & Inventory pages use warm neutral workspace (#F3F2EC)
  const isWarmWorkspace =
    location.pathname.startsWith('/app/suppliers') ||
    location.pathname.startsWith('/app/orders') ||
    location.pathname.startsWith('/app/inventory');

  const fetchNotifications = async () => {
    try {
      const res = await apiClient.get<{ results: NotificationItem[] }>('/notifications/');
      setNotifications(res.data.results || []);
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    void fetchNotifications();
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markRead = async (id: number) => {
    await apiClient.post(`/notifications/${id}/mark-read/`);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  const markAllRead = async () => {
    await apiClient.post('/notifications/mark-all-read/');
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!globalSearch.trim()) return;
    if (!location.pathname.startsWith('/app/suppliers') && !location.pathname.startsWith('/app/orders')) {
      navigate('/app/suppliers');
    }
  };

  return (
    <div
      className={`min-h-screen flex transition-colors duration-300 ${
        isWarmWorkspace ? 'bg-[#F3F2EC] text-[#252B27]' : 'bg-[#101916] text-[#F3F2EC]'
      }`}
    >
      {/* Left Expandable Navigation */}
      <motion.aside
        animate={{ width: expanded ? 248 : 72 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="sticky top-0 h-screen shrink-0 border-r border-[#26342E] bg-[#101916] text-[#F3F2EC] flex flex-col justify-between z-30"
      >
        <div>
          <div className="flex h-16 items-center justify-between border-b border-[#26342E] px-4">
            <Link to="/app" className="overflow-hidden">
              <SupplyGuardLogo theme="dark" compact={!expanded} />
            </Link>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Collapse navigation' : 'Expand navigation'}
              className="p-1.5 text-[#8A928C] hover:text-[#E6A34A]"
            >
              {expanded ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>

          <nav className="py-3 space-y-0.5 px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  title={item.label}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'border-l-2 border-[#E6A34A] bg-[#19241F] text-[#F3F2EC]'
                        : 'border-l-2 border-transparent text-[#8A928C] hover:bg-[#19241F]/60 hover:text-[#F3F2EC]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {expanded && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-[#26342E] p-3">
          {expanded && (
            <div className="mb-3 border border-[#26342E] bg-[#19241F] px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#89967A]">
                {user?.profile?.role_display || 'Operator'}
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-[#F3F2EC]">
                {user?.first_name ? `${user.first_name} ${user.last_name}` : user?.username}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-3 py-2 text-xs font-medium text-[#8A928C] hover:text-[#D65C54]"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {expanded && <span>Sign Out</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header
          className={`sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b px-6 ${
            isWarmWorkspace
              ? 'border-[#DCDAD0] bg-[#FFFFFF]/95 text-[#252B27]'
              : 'border-[#26342E] bg-[#101916]/95 text-[#F3F2EC]'
          } backdrop-blur-sm`}
        >
          <form onSubmit={handleGlobalSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A928C]" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search suppliers, PO numbers, SKUs..."
              className={`w-full border py-2 pl-9 pr-3 text-xs outline-none ${
                isWarmWorkspace
                  ? 'border-[#DCDAD0] bg-[#F3F2EC] text-[#252B27] focus:border-[#244A3B]'
                  : 'border-[#26342E] bg-[#19241F] text-[#F3F2EC] focus:border-[#E6A34A]'
              }`}
            />
          </form>

          <div className="flex items-center gap-3">
            {/* Date Range Filter */}
            <select
              aria-label="Date range filter"
              value={String(dateRangeDays)}
              onChange={(e) => {
                const v = e.target.value;
                setDateRangeDays(v === 'all' ? 'all' : Number(v));
              }}
              className={`border px-3 py-1.5 text-xs font-medium outline-none ${
                isWarmWorkspace
                  ? 'border-[#DCDAD0] bg-[#F3F2EC] text-[#252B27]'
                  : 'border-[#26342E] bg-[#19241F] text-[#F3F2EC]'
              }`}
            >
              <option value="all">All Windows</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="180">Last 180 Days</option>
            </select>

            {/* Quick CSV shortcut */}
            <Link
              to="/app/reports"
              title="Analytics & Exports"
              className={`hidden sm:inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium ${
                isWarmWorkspace
                  ? 'border-[#DCDAD0] text-[#252B27] hover:bg-[#F3F2EC]'
                  : 'border-[#26342E] text-[#8A928C] hover:text-white'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Reports
            </Link>

            {/* Notification Center Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => setNotifOpen((v) => !v)}
                className={`relative flex h-9 w-9 items-center justify-center border ${
                  isWarmWorkspace
                    ? 'border-[#DCDAD0] bg-[#F3F2EC] text-[#252B27]'
                    : 'border-[#26342E] bg-[#19241F] text-[#F3F2EC]'
                }`}
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center bg-[#D65C54] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 border border-[#26342E] bg-[#19241F] text-[#F3F2EC] shadow-2xl z-50">
                  <div className="flex items-center justify-between border-b border-[#26342E] px-4 py-3">
                    <span className="font-display text-xs font-bold uppercase tracking-[0.14em]">
                      Operational Alerts ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E6A34A] hover:underline"
                    >
                      <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[#26342E]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[#8A928C]">No alerts recorded.</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={`p-3.5 text-xs ${n.is_read ? 'opacity-60' : 'bg-[#101916]/60'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#F3F2EC]">{n.title}</span>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                n.priority === 'critical' || n.priority === 'high'
                                  ? 'text-[#D65C54]'
                                  : 'text-[#E6A34A]'
                              }`}
                            >
                              {n.priority}
                            </span>
                          </div>
                          <p className="mt-1 text-[#8A928C]">{n.message}</p>
                          {!n.is_read && (
                            <button
                              type="button"
                              onClick={() => markRead(n.id)}
                              className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[#E6A34A] hover:underline"
                            >
                              Acknowledge
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Link */}
            <Link
              to="/app/settings"
              className={`hidden md:flex items-center gap-2 border px-3 py-1.5 text-xs ${
                isWarmWorkspace
                  ? 'border-[#DCDAD0] bg-[#F3F2EC] text-[#252B27]'
                  : 'border-[#26342E] bg-[#19241F] text-[#F3F2EC]'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#89967A]" />
              <span className="font-semibold">{user?.username}</span>
            </Link>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-6 lg:p-8">
          <Outlet context={{ globalSearch, dateRangeDays } satisfies WorkspaceOutletContext} />
        </main>
      </div>
    </div>
  );
};

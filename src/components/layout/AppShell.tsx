import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import {
  Bell,
  Bot,
  ChevronDown,
  ChevronRight,
  Cpu,
  LayoutDashboard,
  ListOrdered,
  ListTodo,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  ShieldCheck,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { PERMISSIONS, hasAnyPermission, hasPermission } from '../../lib/permissions';
import { useCurrentUser, useLogout } from '../../features/auth/useAuth';
import { useUnreadNotificationCount } from '../../features/notifications/useNotifications';
import { Button, ThemeToggle } from '../common';

const navItems = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tasks', label: 'Tasks', icon: ListTodo, end: false },
  { to: '/expenses', label: 'Expenses', icon: Wallet, end: false },
  { to: '/llm-providers', label: 'LLM Providers', icon: Cpu, end: false },
  { to: '/fallback-chain', label: 'Fallback Chain', icon: ListOrdered, end: false },
  { to: '/assistant', label: 'AI Assistant', icon: Bot, end: false },
  { to: '/api-logs', label: 'API Logs', icon: ScrollText, end: false },
  { to: '/notifications', label: 'Notifications', icon: Bell, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

export function AppShell() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserQuery = useCurrentUser();
  const unreadQuery = useUnreadNotificationCount();
  const logout = useLogout();
  const user = currentUserQuery.data;
  const unreadCount = unreadQuery.data?.count ?? 0;
  const canReadRoles = hasPermission(user, PERMISSIONS.ROLES_READ);
  const canReadUsers = hasPermission(user, PERMISSIONS.USERS_READ);
  const canManageApp = hasAnyPermission(user, [
    PERMISSIONS.ROLES_READ,
    PERMISSIONS.USERS_READ,
  ]);
  const [adminOpen, setAdminOpen] = useState(
    location.pathname.startsWith('/admin'),
  );

  const adminSubItems = [
    ...(canReadRoles
      ? [{ to: '/admin/roles', label: 'Roles', icon: ShieldCheck }]
      : []),
    ...(canReadUsers
      ? [{ to: '/admin/users', label: 'Users', icon: Users }]
      : []),
  ];

  useEffect(() => {
    if (!profileMenuOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileMenuOpen]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-bg text-text">
      <div className="flex min-h-screen w-full flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-border bg-surface p-5 lg:flex lg:flex-col">
          <div className="mb-8 flex items-center gap-3 px-2">
            <img
              src="/pwa-192x192.png"
              alt="Tovam logo"
              className="h-9 w-9 shrink-0 rounded-xl object-cover"
            />
            <div>
              <p className="text-[11px] font-semibold tracking-wider text-primary-soft">
                PERSONAL OS
              </p>
              <p className="text-base font-bold tracking-tight">Your Assistant</p>
            </div>
          </div>

          <nav aria-label="Primary" className="flex-1 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'bg-primary/15 text-primary-subtle'
                        : 'text-text-muted hover:bg-surface-hover hover:text-text'
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}

            {canManageApp && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setAdminOpen((prev) => !prev)}
                  aria-expanded={adminOpen}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    location.pathname.startsWith('/admin')
                      ? 'text-text'
                      : 'text-text-muted hover:bg-surface-hover hover:text-text'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <ShieldCheck size={18} aria-hidden="true" />
                    Admin
                  </span>
                  {adminOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                </button>

                {adminOpen && (
                  <div className="mt-1 space-y-1 pl-4">
                    {adminSubItems.map((sub) => {
                      const SubIcon = sub.icon;
                      return (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                              isActive
                                ? 'bg-primary/15 text-primary-subtle'
                                : 'text-text-muted hover:bg-surface-hover hover:text-text'
                            }`
                          }
                        >
                          <SubIcon size={15} aria-hidden="true" />
                          {sub.label}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>

          <p className="px-2 text-xs text-text-muted">
            Personal AI Operating System
          </p>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-border bg-surface/80 px-3 py-2.5 backdrop-blur-md sm:px-5 sm:py-3.5 lg:px-8">
            <div className="flex items-center gap-3 lg:hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </Button>
              <span className="font-semibold tracking-tight">Your Assistant</span>
            </div>

            <div className="hidden text-xs text-text-muted lg:block">
              Personal Workspace
            </div>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />

              <NavLink
                to="/notifications"
                aria-label="Open notifications"
                className="relative rounded-xl border border-border bg-surface-hover p-2.5 text-text-secondary transition hover:text-text"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>

              <div className="relative" ref={profileMenuRef}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setProfileMenuOpen((prev) => !prev)}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Open profile menu"
                  leftIcon={<User size={15} />}
                >
                  <span className="hidden sm:inline">{user?.name ?? 'Profile'}</span>
                </Button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-border bg-surface p-2 shadow-2xl"
                  >
                    {user && (
                      <div className="border-b border-border px-3 py-2">
                        <p className="truncate text-sm font-medium text-text">
                          {user.name}
                        </p>
                        <p className="truncate text-xs text-text-muted">
                          {user.email}
                        </p>
                      </div>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        logout();
                        navigate('/login', { replace: true });
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-rose-500 transition hover:bg-rose-500/10 dark:text-rose-300"
                    >
                      <LogOut size={15} />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile navigation"
              className="space-y-1 border-b border-border bg-surface px-4 py-3 lg:hidden"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? 'bg-primary/15 text-primary-subtle'
                          : 'text-text-muted hover:bg-surface-hover hover:text-text'
                      }`
                    }
                  >
                    <Icon size={18} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                );
              })}

              {canManageApp && (
                <div className="space-y-1 pt-1">
                  <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                    Admin
                  </p>
                  {adminSubItems.map((sub) => {
                    const SubIcon = sub.icon;
                    return (
                      <NavLink
                        key={sub.to}
                        to={sub.to}
                        onClick={() => setMobileMenuOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                            isActive
                              ? 'bg-primary/15 text-primary-subtle'
                              : 'text-text-muted hover:bg-surface-hover hover:text-text'
                          }`
                        }
                      >
                        <SubIcon size={16} aria-hidden="true" />
                        {sub.label}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </nav>
          )}

          <main className="min-w-0 flex-1 px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}


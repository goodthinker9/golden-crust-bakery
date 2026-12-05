import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminBranches } from '@/hooks/useAdmin';
import type { Role } from '@/types/api';
import { initials } from '@/lib/adminFormat';

// ─────────────────────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────────────────────
interface AdminContextValue {
  role: Role;
  branches: Array<{ id: string; name: string; slug: string }>;
  branchId: string;
  setBranchId: (id: string) => void;
  isSuper: boolean;
  canManage: boolean;
  activeBranchId: string;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdminContext(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdminContext must be used inside <AdminShell>');
  return ctx;
}

// ─────────────────────────────────────────────────────────────
// Navigation
// ─────────────────────────────────────────────────────────────
type NavItem = {
  to: string;
  label: string;
  roles: Role[];
  icon: string;
  end?: boolean;
};

const NAV: NavItem[] = [
  {
    to: '/admin',
    label: 'Overview',
    roles: ['super_admin', 'branch_manager', 'staff'],
    end: true,
    icon: 'M3 12l9-8 9 8M5 10v10h14V10',
  },
  {
    to: '/admin/orders',
    label: 'Orders',
    roles: ['super_admin', 'branch_manager', 'staff'],
    icon: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  },
  {
    to: '/admin/inventory',
    label: 'Daily bake',
    roles: ['super_admin', 'branch_manager', 'staff'],
    icon: 'M4 7h16v13H4zM8 7V4h8v3M9 12h6',
  },
  {
    to: '/admin/products',
    label: 'Products',
    roles: ['super_admin', 'branch_manager', 'staff'],
    icon: 'M4 8l8-4 8 4-8 4-8-4zm0 0v8l8 4 8-4V8',
  },
  {
    to: '/admin/categories',
    label: 'Categories',
    roles: ['super_admin'],
    icon: 'M4 5h16M4 12h16M4 19h10',
  },
  {
    to: '/admin/branches',
    label: 'Branches',
    roles: ['super_admin', 'branch_manager'],
    icon: 'M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6',
  },
  {
    to: '/admin/team',
    label: 'Team',
    roles: ['super_admin'],
    icon: 'M16 20v-2a4 4 0 00-8 0v2M12 12a4 4 0 100-8 4 4 0 000 8z',
  },
  {
    to: '/admin/moderation',
    label: 'Moderation',
    roles: ['super_admin'],
    icon: 'M12 3l8 4v6c0 5-3.5 7-8 8-4.5-1-8-3-8-8V7l8-4zM9 12l2 2 4-4',
  },
  {
    to: '/admin/reports',
    label: 'Reports',
    roles: ['super_admin', 'branch_manager', 'staff'],
    icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  },
  {
    to: '/admin/audit',
    label: 'Audit log',
    roles: ['super_admin'],
    icon: 'M9 12h6M9 16h6M7 4h10l3 3v13H4V4h3z',
  },
];

const TITLES: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/orders': 'Orders',
  '/admin/inventory': 'Daily bake',
  '/admin/products': 'Products',
  '/admin/categories': 'Categories',
  '/admin/branches': 'Branches',
  '/admin/team': 'Team',
  '/admin/moderation': 'Moderation',
  '/admin/reports': 'Reports',
  '/admin/audit': 'Audit log',
};

function NavIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Theme
// ─────────────────────────────────────────────────────────────
function useAdminTheme() {
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const stored = window.localStorage.getItem('gc-admin-theme');
    if (stored) return stored === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    window.localStorage.setItem('gc-admin-theme', dark ? 'dark' : 'light');
  }, [dark]);

  return [dark, setDark] as const;
}

// ─────────────────────────────────────────────────────────────
// Shell
// ─────────────────────────────────────────────────────────────
export function AdminShell() {
  const { profile, role: authRole, signOut } = useAuth();
  const role = (authRole ?? 'staff') as Role;
  const isSuper = role === 'super_admin';
  const canManage = isSuper || role === 'branch_manager';

  const { data: branches = [], isLoading: branchesLoading } = useAdminBranches();
  const [branchId, setBranchId] = useState<string>('');
  const [navOpen, setNavOpen] = useState(false);
  const [dark, setDark] = useAdminTheme();

  const location = useLocation();
  const navigate = useNavigate();

  // Default the switcher to the first visible branch for non-super users.
  useEffect(() => {
    if (branchesLoading || branches.length === 0) return;
    if (isSuper) return;
    if (!branchId || !branches.some((b) => b.id === branchId)) {
      setBranchId(branches[0].id);
    }
  }, [branches, branchesLoading, branchId, isSuper]);

  const activeBranchId = branchId || branches[0]?.id || '';

  const items = useMemo(() => NAV.filter((item) => item.roles.includes(role)), [role]);

  const title = TITLES[location.pathname] ?? 'Dashboard';

  const ctx: AdminContextValue = {
    role,
    branches,
    branchId: isSuper ? branchId : activeBranchId,
    setBranchId,
    isSuper,
    canManage,
    activeBranchId,
  };

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-dvh bg-background text-text-primary">
        {/* Sidebar */}
        <aside
          className={clsx(
            'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface',
            'transition-transform duration-300 lg:translate-x-0',
            navOpen ? 'translate-x-0' : '-translate-x-full'
          )}
          aria-label="Dashboard navigation"
        >
          <div className="flex h-16 items-center justify-between border-b border-border px-5">
            <Link to="/admin" className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold-500 text-sm font-bold text-brown-900">
                GC
              </span>
              <span>
                <span className="block font-display text-sm leading-tight">Golden Crust</span>
                <span className="block text-2xs uppercase tracking-widest text-text-muted">
                  Operations
                </span>
              </span>
            </Link>
            <button
              type="button"
              className="rounded-lg p-1.5 text-text-muted hover:bg-cream-100 dark:hover:bg-brown-800 lg:hidden"
              onClick={() => setNavOpen(false)}
              aria-label="Close navigation"
            >
              ✕
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <ul className="space-y-1">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setNavOpen(false)}
                    className={({ isActive }) =>
                      clsx(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                        isActive
                          ? 'bg-gold-300/25 font-semibold text-text-primary dark:bg-gold-500/15'
                          : 'text-text-secondary hover:bg-cream-100 dark:hover:bg-brown-800'
                      )
                    }
                  >
                    <NavIcon path={item.icon} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-border p-3">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-text-muted hover:bg-cream-100 dark:hover:bg-brown-800"
            >
              ← Back to the bakery
            </Link>
          </div>
        </aside>

        {navOpen && (
          <button
            type="button"
            aria-label="Close navigation overlay"
            className="fixed inset-0 z-40 bg-brown-900/50 lg:hidden"
            onClick={() => setNavOpen(false)}
          />
        )}

        {/* Main column */}
        <div className="lg:pl-64">
          <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
              <button
                type="button"
                onClick={() => setNavOpen(true)}
                className="rounded-lg border border-border p-2 text-text-secondary lg:hidden"
                aria-label="Open navigation"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
                </svg>
              </button>

              <nav aria-label="Breadcrumb" className="min-w-0">
                <ol className="flex items-center gap-1.5 text-xs text-text-muted">
                  <li>
                    <Link to="/admin" className="hover:text-text-primary">
                      Admin
                    </Link>
                  </li>
                  {location.pathname !== '/admin' && (
                    <>
                      <li aria-hidden="true">/</li>
                      <li className="truncate font-medium text-text-secondary" aria-current="page">
                        {title}
                      </li>
                    </>
                  )}
                </ol>
              </nav>

              <div className="ml-auto flex items-center gap-2">
                {branches.length > 0 && (isSuper || branches.length > 1) && (
                  <select
                    value={branchId}
                    onChange={(event) => setBranchId(event.target.value)}
                    aria-label="Switch branch"
                    className="h-9 max-w-[11rem] rounded-lg border border-border bg-surface px-2 text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-accent/60"
                  >
                    {isSuper && <option value="">All branches</option>}
                    {branches.map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name.replace('Golden Crust – ', '')}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setDark(!dark)}
                  className="rounded-lg border border-border p-2 text-text-secondary hover:border-accent"
                  aria-label={dark ? 'Use light theme' : 'Use dark theme'}
                  title={dark ? 'Light mode' : 'Dark mode'}
                >
                  {dark ? (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <circle cx="12" cy="12" r="4" />
                      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" strokeLinecap="round" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" strokeLinecap="round" />
                    </svg>
                  )}
                </button>

                <div className="flex items-center gap-2 rounded-full border border-border py-1 pl-1 pr-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brown-900 text-2xs font-bold text-cream-50 dark:bg-gold-500 dark:text-brown-900">
                    {initials(profile?.full_name)}
                  </span>
                  <span className="hidden text-xs sm:block">
                    <span className="block font-medium leading-tight">
                      {profile?.full_name ?? 'Staff'}
                    </span>
                    <span className="block text-2xs uppercase tracking-wider text-text-muted">
                      {role.replace('_', ' ')}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    navigate('/login');
                  }}
                  className="hidden rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-secondary hover:border-accent sm:block"
                >
                  Sign out
                </button>
              </div>
            </div>
          </header>

          <main className="px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  );
}

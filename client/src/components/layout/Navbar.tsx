import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { m, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/store/cartStore';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { MenuDropdown } from '@/components/layout/MenuDropdown';
import { Button } from '@/components/ui/Button';
import { useBranches } from '@/hooks/useBranches';
import { isLondonTimeOpen } from '@/lib/londonTime';
import { clsx } from 'clsx';

const NAV_LINKS = [
  { to: '/menu',      label: 'Menu' },
  { to: '/cakes',     label: 'Cakes' },
  { to: '/coffee',    label: 'Coffee' },
  { to: '/locations', label: 'Locations' },
  { to: '/journal',   label: 'Journal' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [navHidden, setNavHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const { user, signOut, isStaff } = useAuth();
  const { itemCount, toggleCart } = useCart();
  const { data: branches = [], isError: branchesError } = useBranches();
  const count = itemCount();
  const navigate = useNavigate();
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();
  const featuredBranch = branches[0];
  // The coffee page opens on a dark photograph, so the clear bar needs light text.
  const overDarkHero = location.pathname === '/coffee' && !scrolled;

  useEffect(() => {
    let lastY = window.scrollY;

    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);

      // Move the bar out of the way going down, back into view going up.
      if (y < 96) setNavHidden(false);
      else if (y > lastY + 8) setNavHidden(true);
      else if (y < lastY - 8) setNavHidden(false);

      lastY = y;
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    navigate('/');
  }

  return (
    <>
      <m.header
        className="pointer-events-none fixed left-0 right-0 top-3 z-40 px-3"
        animate={prefersReducedMotion ? undefined : { y: navHidden && !menuOpen && !megaOpen ? -96 : 0 }}
        transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }}
      >
        <nav
          className={clsx(
            'nav-shell pointer-events-auto',
            scrolled && 'is-scrolled',
            overDarkHero && 'nav-shell--on-dark'
          )}
        >
          {/* Logo */}
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 font-display text-xl font-bold tracking-tight text-text-primary transition-colors hover:text-accent-ink"
          >
            <span className="brand-mark" aria-hidden>✦</span>
            <span>Golden Crust</span>
          </Link>

          {/* Desktop nav */}
          <ul className="hidden md:flex items-center gap-1">
            {/* Menu — mega-dropdown trigger (reference behaviour) */}
            <li
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <NavLink
                to="/menu"
                className={({ isActive }) =>
                  clsx(
                    'px-3 py-2 rounded-full text-sm font-sans font-medium transition-colors duration-150',
                    isActive
                      ? 'text-accent-ink'
                      : 'text-text-secondary hover:text-text-primary hover:bg-cream-100 dark:hover:bg-brown-800'
                  )
                }
              >
                Menu <span aria-hidden className="text-[0.6em] align-middle">▾</span>
              </NavLink>
              <MenuDropdown open={megaOpen} onClose={() => setMegaOpen(false)} />
            </li>
            {NAV_LINKS.slice(1).map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    clsx(
                      'px-3 py-2 rounded-full text-sm font-sans font-medium transition-colors duration-150',
                      isActive
                        ? 'text-accent-ink'
                        : 'text-text-secondary hover:text-text-primary hover:bg-cream-100 dark:hover:bg-brown-800'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {/* Today's opening hours */}
            {featuredBranch ? (
              <span className="nav-shell__hours hidden lg:inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-border px-3 py-2 text-xs font-sans text-text-muted tabular-nums">
                <span className={`h-2 w-2 rounded-full ${isLondonTimeOpen(featuredBranch.opens_at, featuredBranch.closes_at, now) ? 'bg-emerald-500' : 'bg-brown-400'}`} aria-hidden />
                {isLondonTimeOpen(featuredBranch.opens_at, featuredBranch.closes_at, now)
                  ? `Open · until ${featuredBranch.closes_at.slice(0, 5)}`
                  : `Closed · ${featuredBranch.opens_at.slice(0, 5)}–${featuredBranch.closes_at.slice(0, 5)}`}
              </span>
            ) : branchesError ? (
              <span className="hidden lg:inline-flex rounded-full border border-border px-3 py-2 text-xs font-sans text-text-muted">
                Opening hours unavailable
              </span>
            ) : null}

            {user ? (
              <>
                {isStaff && (
                  <Link
                    to="/admin"
                    className="text-sm font-sans font-medium text-accent-ink hover:underline"
                  >
                    Dashboard
                  </Link>
                )}
                <Link
                  to="/account"
                  className="text-sm font-sans font-medium text-text-secondary hover:text-text-primary transition-colors"
                >
                  Account
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm font-sans font-medium text-text-muted hover:text-text-primary transition-colors"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/login" className="shrink-0 whitespace-nowrap">
                <Button size="sm" variant="ghost" className="whitespace-nowrap">Sign in</Button>
              </Link>
            )}

            <Link to="/order" className="shrink-0 whitespace-nowrap">
              <Button size="sm" magnetic className="nav-shell__cta whitespace-nowrap">Order now</Button>
            </Link>

            {/* Cart button */}
            <button
              onClick={toggleCart}
              className="relative shrink-0 rounded-full p-2 whitespace-nowrap text-text-secondary transition-colors hover:text-text-primary"
              aria-label={`Shopping cart, ${count} items`}
            >
              🧺
              {count > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-accent text-cream-50 text-2xs font-bold flex items-center justify-center tabular-nums">
                  {count > 9 ? '9+' : count}
                </span>
              )}
            </button>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-text-primary"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            <span className="flex flex-col gap-1.5 w-5">
              <m.span
                animate={menuOpen ? { rotate: 45, y: 8 } : { rotate: 0, y: 0 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
              <m.span
                animate={menuOpen ? { opacity: 0 } : { opacity: 1 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
              <m.span
                animate={menuOpen ? { rotate: -45, y: -8 } : { rotate: 0, y: 0 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
            </span>
          </button>
        </nav>
      </m.header>

      {/* Mobile full-screen navigation */}
      <AnimatePresence>
        {menuOpen && (
          <m.div
            id="mobile-navigation"
            className="fixed inset-0 z-30 flex min-h-dvh flex-col bg-background px-6 pb-8 pt-28 md:hidden"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: [0.19, 1, 0.22, 1] }}
          >
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Where mornings begin</p>
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      clsx(
                        'rounded-xl px-2 py-2 font-display text-4xl leading-tight transition-colors',
                        isActive ? 'text-accent-ink' : 'text-text-primary hover:text-accent-ink'
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-4 border-t border-border pt-5">
                {featuredBranch && (
                  <p className="text-sm text-text-muted">
                    {featuredBranch.name.replace('Golden Crust – ', '')} · {isLondonTimeOpen(featuredBranch.opens_at, featuredBranch.closes_at, now) ? 'Open now' : 'Closed'} · {featuredBranch.opens_at.slice(0, 5)}–{featuredBranch.closes_at.slice(0, 5)}
                  </p>
                )}
                <Link to="/order" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full" size="md">Order now</Button>
                </Link>
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); toggleCart(); }}
                  className="flex h-11 items-center justify-center rounded-full border border-border text-sm font-medium text-text-primary"
                >
                  Your box ({count})
                </button>
                {user ? (
                  <div className="flex items-center justify-center gap-4 text-sm">
                    {isStaff && (
                      <Link to="/admin" onClick={() => setMenuOpen(false)} className="font-medium text-accent-ink">Dashboard</Link>
                    )}
                    <Link to="/account" onClick={() => setMenuOpen(false)} className="text-text-secondary">Account</Link>
                    <button onClick={handleSignOut} className="text-text-muted">Sign out</button>
                  </div>
                ) : (
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="text-sm text-center text-text-secondary">
                    Sign in
                  </Link>
                )}
              </div>
          </m.div>
        )}
      </AnimatePresence>
      <CartDrawer />
    </>
  );
}

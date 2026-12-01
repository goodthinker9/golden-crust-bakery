import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/store/cartStore';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { Button } from '@/components/ui/Button';
import { clsx } from 'clsx';

const NAV_LINKS = [
  { to: '/menu',      label: 'Menu' },
  { to: '/cakes',     label: 'Cakes' },
  { to: '/coffee',    label: 'Coffee' },
  { to: '/locations', label: 'Locations' },
  { to: '/journal',   label: 'Journal' },
];

function getCurrentHours() {
  const now = new Date();
  const h = now.getHours().toString().padStart(2, '0');
  const m = now.getMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [time, setTime] = useState(getCurrentHours());
  const { user, signOut } = useAuth();
  const { itemCount, toggleCart } = useCart();
  const count = itemCount();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setTime(getCurrentHours()), 60_000);
    return () => clearInterval(interval);
  }, []);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <>
      <header
        className={clsx(
          'fixed top-0 left-0 right-0 z-40 transition-all duration-300',
          scrolled
            ? 'bg-background/90 backdrop-blur-md border-b border-border shadow-sm py-3'
            : 'bg-transparent py-5'
        )}
      >
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            to="/"
            className="font-display text-xl font-semibold text-text-primary hover:text-accent transition-colors"
          >
            Golden Crust
          </Link>

          {/* Desktop nav */}
          <ul className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  className={({ isActive }) =>
                    clsx(
                      'px-3 py-2 rounded-lg text-sm font-sans font-medium transition-colors duration-150',
                      isActive
                        ? 'text-accent'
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
            <span className="text-xs font-sans text-text-muted tabular-nums">
              Open until 18:00 · {time}
            </span>

            {user ? (
              <>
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
              <Link to="/login">
                <Button size="sm" variant="ghost">Sign in</Button>
              </Link>
            )}

            <Link to="/order">
              <Button size="sm" magnetic>Order now</Button>
            </Link>

            {/* Cart button */}
            <button
              onClick={toggleCart}
              className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary transition-colors"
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
          >
            <span className="flex flex-col gap-1.5 w-5">
              <motion.span
                animate={menuOpen ? { rotate: 45, y: 8 } : { rotate: 0, y: 0 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
              <motion.span
                animate={menuOpen ? { opacity: 0 } : { opacity: 1 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
              <motion.span
                animate={menuOpen ? { rotate: -45, y: -8 } : { rotate: 0, y: 0 }}
                className="block h-0.5 w-full bg-current rounded-full"
              />
            </span>
          </button>
        </nav>
      </header>

      {/* Mobile slide-in menu */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-30 bg-brown-900/40 backdrop-blur-sm md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.div
              className="fixed top-0 right-0 bottom-0 z-30 w-72 bg-background border-l border-border p-6 flex flex-col gap-6 md:hidden"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg text-text-primary">Golden Crust</span>
                <button onClick={() => setMenuOpen(false)} className="p-1 text-text-muted">✕</button>
              </div>

              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMenuOpen(false)}
                    className={({ isActive }) =>
                      clsx(
                        'px-3 py-2.5 rounded-xl text-base font-sans font-medium transition-colors',
                        isActive ? 'text-accent bg-gold-300/10' : 'text-text-primary hover:bg-cream-100 dark:hover:bg-brown-800'
                      )
                    }
                  >
                    {link.label}
                  </NavLink>
                ))}
              </nav>

              <div className="mt-auto flex flex-col gap-3">
                <Link to="/order" onClick={() => setMenuOpen(false)}>
                  <Button className="w-full" size="md">Order now</Button>
                </Link>
                {user ? (
                  <button onClick={handleSignOut} className="text-sm text-center text-text-muted">
                    Sign out
                  </button>
                ) : (
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="text-sm text-center text-text-secondary">
                    Sign in
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <CartDrawer />
    </>
  );
}

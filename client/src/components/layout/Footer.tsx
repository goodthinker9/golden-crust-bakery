import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/hooks/useApi';
import { useBranches } from '@/hooks/useBranches';
import type { NewsletterData, Branch } from '@/types/api';

const STATIC_BRANCHES = [
  { name: 'Marylebone', address: '42 Chiltern Street, W1U 7QJ', slug: 'marylebone', opens_at: '07:00', closes_at: '18:00' },
  { name: 'Shoreditch',  address: '78 Redchurch Street, E2 7DP', slug: 'shoreditch', opens_at: '08:00', closes_at: '17:00' },
  { name: 'Notting Hill', address: '15 Portobello Road, W11 2DY', slug: 'notting-hill', opens_at: '07:30', closes_at: '18:30' },
];

function isBranchOpen(opensAt: string, closesAt: string): boolean {
  const tz = 'Europe/London';
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
  const [h, m] = timeStr.split(':').map(Number);
  const [oh, om] = opensAt.split(':').map(Number);
  const [ch, cm] = closesAt.split(':').map(Number);
  const mins = h * 60 + m;
  return mins >= oh * 60 + om && mins < ch * 60 + cm;
}

const LINKS = [
  { label: 'Menu',      to: '/menu' },
  { label: 'Cakes',     to: '/cakes' },
  { label: 'Coffee',    to: '/coffee' },
  { label: 'Locations', to: '/locations' },
  { label: 'Journal',   to: '/journal' },
  { label: 'About',     to: '/about' },
  { label: 'Contact',   to: '/contact' },
];

export function Footer() {
  const reducedMotion = useReducedMotion();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { data: liveBranches = [] } = useBranches();

  // Merge live data (opens_at, closes_at) over static fallback
  const branches = STATIC_BRANCHES.map((s) => {
    const live = (liveBranches as Branch[]).find((b) => b.slug === s.slug);
    return { ...s, opens_at: live?.opens_at ?? s.opens_at, closes_at: live?.closes_at ?? s.closes_at };
  });

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email } satisfies NewsletterData),
      });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not subscribe. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="mt-auto bg-brown-900 text-cream-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="md:col-span-1 flex flex-col gap-4">
          <Link to="/" className="font-display text-3xl font-bold text-cream-50">
            Golden Crust
          </Link>
          <p className="text-sm text-cream-100/75 leading-relaxed max-w-xs">
            Handcrafted bread, pastries and celebration cakes across London since 2015.
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-brown-400 mb-4">
            Explore
          </h3>
          <ul className="flex flex-col gap-2">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="text-sm text-cream-100/75 hover:text-cream-50 transition-colors duration-150"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Branch addresses */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-brown-400 mb-4">
            Our Locations
          </h3>
          <ul className="flex flex-col gap-4">
            {branches.map((b) => {
              const open = isBranchOpen(b.opens_at, b.closes_at);
              return (
                <li key={b.slug}>
                  <Link
                    to={`/locations/${b.slug}`}
                    className="flex items-center gap-2 text-sm text-cream-100/75 hover:text-cream-50 transition-colors"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${open ? 'bg-emerald-400' : 'bg-brown-500'}`} />
                    {b.name}
                    <span className="text-brown-500 text-xs ml-auto">{open ? 'Open' : 'Closed'}</span>
                  </Link>
                  <p className="text-xs text-brown-400 ml-3.5">{b.address}</p>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-brown-400 mb-4">
            In the loop
          </h3>
          <p className="text-sm text-cream-100/75 mb-4 leading-relaxed">
            New seasonal specials, baking guides, and early access to cake bookings.
          </p>
          {submitted ? (
            <p className="text-sm text-gold-400 font-medium" role="status">
              You're subscribed — look out for our next dispatch.
            </p>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col gap-2" noValidate>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                placeholder="your@email.com"
                required
                aria-label="Email address for newsletter"
                className="h-10 px-3 rounded-lg bg-brown-800 border border-brown-700 text-cream-100 placeholder:text-brown-400 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
              {error && <p className="text-xs text-red-300" role="alert">{error}</p>}
              <Button type="submit" variant="primary" size="sm" loading={submitting}>
                Subscribe to the journal
              </Button>
            </form>
          )}
        </div>
      </div>

      <div className="footer-wordmark mx-auto max-w-7xl overflow-hidden px-4 sm:px-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-brown-400">
          Go on, take a bite
        </p>
        <motion.img
          src="/images/hero-croissant.png"
          alt=""
          aria-hidden="true"
          initial={reducedMotion ? false : { opacity: 0, y: 32, rotate: -18, scale: 0.82 }}
          whileInView={{ opacity: 1, y: 0, rotate: -8, scale: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.8, delay: 0.12, ease: [0.19, 1, 0.22, 1] }}
          className="footer-wordmark__croissant"
        />
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 72, scale: 0.94 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
          className="whitespace-nowrap font-display text-[clamp(4.5rem,13vw,12rem)] font-black leading-[0.78] tracking-[-0.08em] text-cream-50"
        >
          Golden Crust
        </motion.p>
      </div>

      {/* Bottom bar */}
      <div className="mt-8 border-t border-brown-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-muted">
          <span>© {new Date().getFullYear()} Golden Crust Bakery Ltd. · Baked before sunrise.</span>
          <div className="flex gap-4 items-center">
            <Link to="/about" className="hover:text-cream-50 transition-colors">About</Link>
            <Link to="/contact" className="hover:text-cream-50 transition-colors">Contact</Link>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="ml-2 hover:text-cream-50 transition-colors"
              aria-label="Back to top"
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

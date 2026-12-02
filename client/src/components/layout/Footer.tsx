import { useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

const BRANCHES = [
  { name: 'Marylebone', address: '42 Chiltern Street, W1U 7QJ', slug: 'marylebone' },
  { name: 'Shoreditch',  address: '78 Redchurch Street, E2 7DP', slug: 'shoreditch' },
  { name: 'Notting Hill', address: '15 Portobello Road, W11 2DY', slug: 'notting-hill' },
];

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
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    if (!email) return;
    // TODO: wire to newsletter service
    setSubmitted(true);
  }

  return (
    <footer className="bg-cream-100 text-text-primary mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Brand */}
        <div className="md:col-span-1 flex flex-col gap-4">
          <Link to="/" className="font-display text-3xl font-bold text-text-primary">
            Golden Crust
          </Link>
          <p className="text-sm text-text-secondary leading-relaxed max-w-xs">
            Handcrafted bread, pastries and celebration cakes across London since 2015.
          </p>
        </div>

        {/* Navigation */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">
            Explore
          </h3>
          <ul className="flex flex-col gap-2">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className="text-sm text-text-secondary hover:text-text-primary transition-colors duration-150"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Branch addresses */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">
            Our Locations
          </h3>
          <ul className="flex flex-col gap-4">
            {BRANCHES.map((b) => (
              <li key={b.slug}>
                <Link
                  to={`/locations/${b.slug}`}
                  className="block text-sm text-text-secondary hover:text-text-primary transition-colors"
                >
                  {b.name}
                </Link>
                <span className="text-xs text-text-muted">{b.address}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Newsletter */}
        <div>
          <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-text-muted mb-4">
            In the loop
          </h3>
          <p className="text-sm text-text-secondary mb-4 leading-relaxed">
            New seasonal specials, baking guides, and early access to cake bookings.
          </p>
          {submitted ? (
            <p className="text-sm text-gold-400 font-medium">You're in — thank you!</p>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                required
                className="h-10 px-3 rounded-lg bg-brown-800 border border-brown-700 text-cream-100 placeholder:text-brown-400 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
              <Button type="submit" variant="primary" size="sm">
                Subscribe
              </Button>
            </form>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl overflow-hidden px-4 sm:px-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-text-muted">
          Go on, take a bite
        </p>
        <p className="whitespace-nowrap font-display text-[clamp(4.5rem,13vw,12rem)] font-black leading-[0.78] tracking-[-0.08em] text-text-primary">
          Golden Crust
        </p>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-text-muted">
          <span>© {new Date().getFullYear()} Golden Crust Bakery Ltd. · Baked before sunrise.</span>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-text-primary transition-colors">Privacy</Link>
            <Link to="/about" className="hover:text-text-primary transition-colors">Terms</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

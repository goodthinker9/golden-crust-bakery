import { useState, FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, STAFF_ROLES } from '@/contexts/AuthContext';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { AuthPageShell } from '@/components/auth/AuthPageShell';
import { PageTransition } from '@/components/layout/PageTransition';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const role = await signIn(email, password);
      // Staff go to the dashboard unless they were sent here from another page.
      const home = role && STAFF_ROLES.includes(role) ? '/admin' : '/account';
      navigate(from ?? home, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageTransition>
      <SEO title="Sign in" description="Sign in to your Golden Crust account." noIndex />
      <AuthPageShell
        eyebrow="Your Golden Crust account"
        title="Welcome back."
        description="Sign in to keep track of your orders and get your next bake ready."
      >
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-text-secondary">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-text-secondary">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <Button type="submit" loading={loading} className="mt-2 w-full">Sign in</Button>
        </form>

        <p className="mt-6 text-center text-sm text-text-muted">
          New here?{' '}
          <Link to="/register" className="font-medium text-accent hover:underline">Create an account</Link>
        </p>
      </AuthPageShell>
    </PageTransition>
  );
}

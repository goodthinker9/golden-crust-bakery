import { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { AuthPageShell } from '@/components/auth/AuthPageShell';
import { PageTransition } from '@/components/layout/PageTransition';

export default function RegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signUp(email, password, fullName);
      setDone(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <PageTransition>
        <SEO title="Create account" description="Create a Golden Crust account." noIndex />
        <AuthPageShell
          eyebrow="One last step"
          title="Check your inbox."
          description={`We've sent a confirmation link to ${email}. Open it to activate your account.`}
        >
          <Button onClick={() => navigate('/login')} variant="outline" className="w-full">Back to sign in</Button>
        </AuthPageShell>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <SEO title="Create account" description="Create a Golden Crust account." noIndex />
      <AuthPageShell
        eyebrow="Make yourself at home"
        title="A fresh start."
        description="Create an account to place orders, save your details and follow your bakes."
      >
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium text-text-secondary">Full name</label>
            <input
              id="name" type="text" autoComplete="name" required
              value={fullName} onChange={(e) => setFullName(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium text-text-secondary">Email</label>
            <input
              id="email" type="email" autoComplete="email" required
              value={email} onChange={(e) => setEmail(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium text-text-secondary">Password</label>
            <input
              id="password" type="password" autoComplete="new-password" required minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          <Button type="submit" loading={loading} className="mt-2 w-full">Create account</Button>
        </form>

        <p className="mt-6 text-center text-sm text-text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent hover:underline">Sign in</Link>
        </p>
      </AuthPageShell>
    </PageTransition>
  );
}

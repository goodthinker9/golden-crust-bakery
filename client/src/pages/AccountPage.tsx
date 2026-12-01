import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { PageTransition } from '@/components/layout/PageTransition';
import { useNavigate } from 'react-router-dom';

export default function AccountPage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <PageTransition>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-16">
        <h1 className="font-display text-3xl text-text-primary mb-8">My account</h1>

        <div className="bg-surface border border-border rounded-2xl p-6 flex flex-col gap-5">
          <div>
            <p className="text-xs font-sans font-medium text-text-muted uppercase tracking-widest mb-1">Name</p>
            <p className="text-text-primary">{profile?.full_name ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs font-sans font-medium text-text-muted uppercase tracking-widest mb-1">Email</p>
            <p className="text-text-primary">{user?.email}</p>
          </div>
          <div>
            <p className="text-xs font-sans font-medium text-text-muted uppercase tracking-widest mb-1">Role</p>
            <p className="text-text-primary capitalize">{profile?.role ?? 'customer'}</p>
          </div>
        </div>

        <div className="mt-8">
          <p className="text-text-muted text-sm mb-6">Order history and preferences — coming in Phase 2.</p>
          <Button variant="outline" onClick={handleSignOut}>Sign out</Button>
        </div>
      </div>
    </PageTransition>
  );
}

import { useState, useEffect, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useMyOrders, useCancelOrder } from '@/hooks/useOrders';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import type { Order } from '@/types/api';

// ── Status badge ──────────────────────────────────────────────
const STATUS_STYLES: Record<string, string> = {
  pending:   'bg-amber-100  text-amber-800  dark:bg-amber-900/30  dark:text-amber-300',
  confirmed: 'bg-blue-100   text-blue-800   dark:bg-blue-900/30   dark:text-blue-300',
  ready:     'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
  collected: 'bg-cream-200  text-text-muted',
  cancelled: 'bg-red-100    text-red-700    dark:bg-red-900/30    dark:text-red-300',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold capitalize ${STATUS_STYLES[status] ?? 'bg-cream-200 text-text-muted'}`}>
      {status}
    </span>
  );
}

// ── Status timeline ───────────────────────────────────────────
const STATUS_STEPS = ['pending', 'confirmed', 'ready', 'collected'];

function StatusTimeline({ current }: { current: string }) {
  const idx = STATUS_STEPS.indexOf(current);
  return (
    <div className="flex items-center gap-0 mt-4">
      {STATUS_STEPS.map((s, i) => (
        <div key={s} className="flex items-center flex-1">
          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs flex-shrink-0 ${
            i <= idx
              ? 'bg-accent border-accent text-cream-50'
              : 'border-border text-text-muted'
          }`}>
            {i < idx ? '✓' : ''}
          </div>
          {i < STATUS_STEPS.length - 1 && (
            <div className={`flex-1 h-0.5 ${i < idx ? 'bg-accent' : 'bg-border'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

// ── Order detail modal ────────────────────────────────────────
function OrderModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const cancelOrder = useCancelOrder();
  const { toast } = useToast();

  const canCancel = order.status === 'pending' && order.pickup_time
    ? new Date(order.pickup_time).getTime() - Date.now() > 2 * 60 * 60 * 1000
    : false;

  async function handleCancel() {
    try {
      await cancelOrder.mutateAsync(order.id);
      toast('Order cancelled', 'info');
      onClose();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not cancel order', 'error');
    }
  }

  return (
    <Modal open onClose={onClose} title={`Order #${order.id.slice(0, 8).toUpperCase()}`} size="md">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <StatusBadge status={order.status} />
          {order.status !== 'cancelled' && <StatusTimeline current={order.status} />}
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <span className="text-text-muted">Branch</span>
          <span className="text-text-primary">{(order.branches as { name?: string } | null)?.name?.replace('Golden Crust – ', '') ?? '—'}</span>
          <span className="text-text-muted">Pickup</span>
          <span className="tabular-nums text-text-primary">
            {order.pickup_time
              ? new Date(order.pickup_time).toLocaleString('en-GB', {
                  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                })
              : '—'}
          </span>
          <span className="text-text-muted">Total</span>
          <span className="font-semibold tabular-nums">£{order.total.toFixed(2)}</span>
        </div>

        {order.order_items && order.order_items.length > 0 && (
          <ul className="flex flex-col gap-1.5 border-t border-border pt-4">
            {order.order_items.map((item) => (
              <li key={item.id} className="flex justify-between text-sm">
                <span className="text-text-secondary">{item.products?.name ?? '—'} × {item.quantity}</span>
                <span className="tabular-nums">£{(item.unit_price * item.quantity).toFixed(2)}</span>
              </li>
            ))}
          </ul>
        )}

        {order.notes && (
          <p className="text-sm text-text-muted bg-cream-100 dark:bg-brown-800 rounded-xl p-3">
            {order.notes}
          </p>
        )}

        {canCancel && (
          <Button
            variant="outline"
            size="sm"
            loading={cancelOrder.isPending}
            onClick={handleCancel}
            className="border-red-300 text-red-600 hover:border-red-500 self-start"
          >
            Cancel order
          </Button>
        )}
      </div>
    </Modal>
  );
}

// ── Profile edit form ─────────────────────────────────────────
function ProfileForm({ onSaved }: { onSaved: () => void }) {
  const { profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [name, setName]   = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile({ full_name: name, phone });
      toast('Profile updated', 'success');
      onSaved();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Update failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 max-w-sm">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-name" className="text-sm font-medium text-text-secondary">Full name</label>
        <input
          id="profile-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
          className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="profile-phone" className="text-sm font-medium text-text-secondary">Phone</label>
        <input
          id="profile-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
          className="h-11 px-3 rounded-xl border border-border bg-surface text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
        />
      </div>
      <div className="flex gap-3">
        <Button type="submit" size="sm" loading={loading}>Save changes</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onSaved}>Cancel</Button>
      </div>
    </form>
  );
}

// ── Main page ─────────────────────────────────────────────────
export default function AccountPage() {
  const { user, profile, signOut, isStaff } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: orders = [], isLoading, refetch } = useMyOrders();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  // Supabase Realtime — notify when order status changes
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('order-status-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const updated = payload.new as { status: string; id: string };
          const statusMessages: Record<string, string> = {
            confirmed: 'Your order has been confirmed!',
            ready:     '🥐 Your order is ready for pickup!',
            collected: 'Order collected — thank you!',
            cancelled: 'Your order has been cancelled.',
          };
          if (statusMessages[updated.status]) {
            toast(statusMessages[updated.status], updated.status === 'ready' ? 'success' : 'info');
          }
          refetch();
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, toast, refetch]);

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <PageTransition>
      <SEO title="My account" noIndex />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5 rounded-[2rem] border border-border bg-cream-100 p-6 sm:p-8">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Your Golden Crust</p>
            <h1 className="font-display text-4xl leading-tight text-text-primary md:text-5xl">
              {profile?.full_name ?? 'My account'}
            </h1>
            <p className="mt-2 text-sm text-text-secondary">{user?.email}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditingProfile(!editingProfile)}>
              {editingProfile ? 'Cancel' : 'Edit profile'}
            </Button>
            {isStaff && (
              <Button variant="outline" size="sm" onClick={() => navigate("/admin")}>Open dashboard</Button>
            )}
            <Button variant="ghost" size="sm" onClick={handleSignOut}>Sign out</Button>
          </div>
        </div>

        {/* Profile editor */}
        {editingProfile && (
          <div className="mb-10 rounded-3xl border border-border bg-surface p-6 shadow-card">
            <h2 className="font-display text-lg text-text-primary mb-4">Edit profile</h2>
            <ProfileForm onSaved={() => setEditingProfile(false)} />
          </div>
        )}

        {/* Order history */}
        <section>
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Your orders</p>
              <h2 className="font-display text-3xl text-text-primary md:text-4xl">Order history.</h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/order')}>Order again</Button>
          </div>

          {isLoading ? (
            <div className="flex flex-col gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-2xl" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              title="No orders yet"
              description="Pre-order pastries or book a celebration cake."
              icon="🧺"
              action={<Button onClick={() => navigate('/order')}>Place your first order</Button>}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {(orders as Order[]).map((order) => (
                <button
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="flex items-center justify-between gap-4 p-4 bg-surface border border-border rounded-2xl hover:border-accent/60 transition-colors text-left w-full"
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-sans font-medium text-text-primary text-sm">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <span className="text-xs text-text-muted capitalize">
                      {order.type} · {(order.branches as { name?: string } | null)?.name?.replace('Golden Crust – ', '') ?? '—'}
                    </span>
                  </div>
                  <div className="text-right flex flex-col gap-1">
                    <span className="font-semibold tabular-nums text-text-primary">
                      £{order.total.toFixed(2)}
                    </span>
                    {order.pickup_time && (
                      <span className="text-xs text-text-muted tabular-nums">
                        {new Date(order.pickup_time).toLocaleDateString('en-GB', {
                          day: 'numeric', month: 'short',
                        })}
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedOrder && (
        <OrderModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </PageTransition>
  );
}

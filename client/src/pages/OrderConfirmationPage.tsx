import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useMyOrder } from '@/hooks/useOrders';
import { SEO } from '@/components/ui/SEO';
import { PageTransition } from '@/components/layout/PageTransition';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { staggerContainer, staggerItem } from '@/lib/animations';
import type { Order } from '@/types/api';

function generateIcs(order: Order): string {
  const branch = order.branches;
  const pickupTs = order.pickup_time ? new Date(order.pickup_time) : new Date();
  const endTs    = new Date(pickupTs.getTime() + 15 * 60 * 1000); // +15 min window

  function fmt(d: Date) {
    return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  }

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Golden Crust Bakery//Order//EN',
    'BEGIN:VEVENT',
    `UID:gcb-order-${order.id}@goldencrustbakery.com`,
    `DTSTART:${fmt(pickupTs)}`,
    `DTEND:${fmt(endTs)}`,
    `SUMMARY:Pick up order at Golden Crust ${branch?.name?.replace('Golden Crust – ', '') ?? ''}`,
    `LOCATION:${branch?.address ?? ''}`,
    `DESCRIPTION:Order #${order.id.slice(0, 8).toUpperCase()} · £${order.total.toFixed(2)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

function downloadIcs(order: Order) {
  const blob = new Blob([generateIcs(order)], { type: 'text/calendar;charset=utf-8' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `golden-crust-order-${order.id.slice(0, 8)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function OrderConfirmationPage() {
  const { id } = useParams<{ id: string }>();
  const { data: order, isLoading } = useMyOrder(id ?? '');

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-lg mx-auto px-4 py-24 flex flex-col gap-6 items-center">
          <Skeleton className="w-20 h-20 rounded-full" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-5 w-48" />
        </div>
      </PageTransition>
    );
  }

  if (!order) {
    return (
      <PageTransition>
        <div className="max-w-lg mx-auto px-4 py-24 text-center">
          <p className="text-text-muted">Order not found.</p>
          <Link to="/account" className="text-accent hover:underline mt-4 inline-block">My orders →</Link>
        </div>
      </PageTransition>
    );
  }

  const branch   = order.branches;
  const pickupTs = order.pickup_time ? new Date(order.pickup_time) : null;

  return (
    <PageTransition>
      <SEO title="Order confirmed!" description="Your Golden Crust order is confirmed." noIndex />

      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <motion.div
          className="flex flex-col items-center text-center gap-6"
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
        >
          {/* Success animation */}
          <motion.div
            variants={staggerItem}
            className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center"
          >
            <motion.span
              className="text-4xl"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.3 }}
            >
              🥐
            </motion.span>
          </motion.div>

          <motion.div variants={staggerItem}>
            <h1 className="font-display text-4xl text-text-primary mb-2">Order confirmed!</h1>
            <p className="text-text-muted">Order #{order.id.slice(0, 8).toUpperCase()}</p>
          </motion.div>

          {/* Summary card */}
          <motion.div variants={staggerItem} className="w-full bg-surface border border-border rounded-2xl p-6 text-left">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <span className="text-text-muted">Branch</span>
              <span className="font-medium text-text-primary">
                {branch?.name?.replace('Golden Crust – ', '') ?? '—'}
              </span>
              {branch?.address && (
                <>
                  <span className="text-text-muted">Address</span>
                  <span className="text-text-secondary">{branch.address}</span>
                </>
              )}
              <span className="text-text-muted">Pickup</span>
              <span className="font-medium text-text-primary tabular-nums">
                {pickupTs
                  ? pickupTs.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) +
                    ' at ' +
                    pickupTs.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
                  : '—'}
              </span>
              <span className="text-text-muted">Total</span>
              <span className="font-semibold text-text-primary tabular-nums">£{order.total.toFixed(2)}</span>
              <span className="text-text-muted">Payment</span>
              <span className="text-text-secondary">Pay at pickup</span>
            </div>
          </motion.div>

          {/* Items */}
          {order.order_items && order.order_items.length > 0 && (
            <motion.ul variants={staggerItem} className="w-full flex flex-col gap-2">
              {order.order_items.map((item) => (
                <li key={item.id} className="flex justify-between text-sm">
                  <span className="text-text-secondary">{item.products?.name ?? '—'} × {item.quantity}</span>
                  <span className="tabular-nums text-text-primary">£{(item.unit_price * item.quantity).toFixed(2)}</span>
                </li>
              ))}
            </motion.ul>
          )}

          {/* Actions */}
          <motion.div variants={staggerItem} className="flex flex-col sm:flex-row gap-3 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => downloadIcs(order as Order)}
            >
              📅 Add to calendar
            </Button>
            <Link to="/account" className="flex-1">
              <Button variant="ghost" className="w-full">My orders →</Button>
            </Link>
          </motion.div>

          <motion.p variants={staggerItem} className="text-xs text-text-muted">
            We'll send a confirmation to your email. If your status changes you'll see a notification here.
          </motion.p>
        </motion.div>
      </div>
    </PageTransition>
  );
}

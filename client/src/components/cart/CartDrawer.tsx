import { createPortal } from 'react-dom';
import { m, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useCart } from '@/store/cartStore';
import { Button } from '@/components/ui/Button';
import { clsx as _clsx } from 'clsx';

export function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQty, total, itemCount } = useCart();
  const count = itemCount();

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <m.div
            className="fixed inset-0 z-40 bg-brown-900/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
          />

          {/* Drawer */}
          <m.aside
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-sm bg-background border-l border-border flex flex-col"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            aria-label="Shopping cart"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-border">
              <h2 className="font-display text-lg text-text-primary">
                Your box
                {count > 0 && (
                  <span className="ml-2 text-sm font-sans font-normal text-text-muted">
                    ({count} {count === 1 ? 'item' : 'items'})
                  </span>
                )}
              </h2>
              <button
                onClick={closeCart}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary transition-colors"
                aria-label="Close cart"
              >
                ✕
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                  <span className="text-4xl">🧺</span>
                  <p className="font-display text-lg text-text-primary">Empty box</p>
                  <p className="text-sm text-text-muted">Add items from the menu to get started.</p>
                </div>
              ) : (
                <ul className="flex flex-col gap-4">
                  {items.map((item) => (
                    <li key={item.product.id} className="flex gap-3">
                      {item.product.image_url && (
                        <img
                          src={item.product.image_url}
                          alt={item.product.name}
                          width={64}
                          height={64}
                          loading="lazy"
                          decoding="async"
                          className="w-16 h-16 rounded-xl object-cover shrink-0 bg-cream-100"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-sans font-medium text-sm text-text-primary truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-text-muted">{item.branchName}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity - 1)}
                            className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-sm text-text-muted hover:border-accent hover:text-accent-ink transition-colors"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="text-sm font-medium tabular-nums">{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.product.id, item.quantity + 1)}
                            className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-sm text-text-muted hover:border-accent hover:text-accent-ink transition-colors"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="text-right flex flex-col justify-between pb-1">
                        <span className="text-sm font-medium text-text-primary tabular-nums">
                          £{(item.product.price * item.quantity).toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeItem(item.product.id)}
                          className="text-xs text-text-muted hover:text-red-500 transition-colors"
                          aria-label={`Remove ${item.product.name}`}
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-border px-5 py-4 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="font-sans text-sm text-text-secondary">Subtotal</span>
                  <span className="font-sans font-semibold text-text-primary tabular-nums">
                    £{total().toFixed(2)}
                  </span>
                </div>
                <Link to="/order" onClick={closeCart}>
                  <Button className="w-full" size="md">Proceed to checkout</Button>
                </Link>
                <p className="text-xs text-text-muted text-center">
                  Pickup only · Payment at pickup
                </p>
              </div>
            )}
          </m.aside>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}

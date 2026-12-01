import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import type { Product, CakeSize, CakeFlavour } from '@/types/api';
import { Button } from '@/components/ui/Button';
import { backdropVariants, modalVariants } from '@/lib/animations';

interface CakeMiniBuilderProps {
  cake: Product;
  onClose: () => void;
}

export function CakeMiniBuilder({ cake, onClose }: CakeMiniBuilderProps) {
  const options = cake.cake_options;
  const navigate = useNavigate();

  const [selectedSize, setSelectedSize] = useState<CakeSize | null>(options?.sizes?.[0] ?? null);
  const [selectedFlavour, setSelectedFlavour] = useState<CakeFlavour | null>(
    options?.flavours?.find((f) => f.available) ?? null
  );
  const [message, setMessage] = useState('');
  const MAX_MSG = 30;

  const totalPrice = cake.price + (selectedSize?.price_addition ?? 0);

  function handleOrder() {
    const params = new URLSearchParams({
      cake: cake.slug,
      size: selectedSize?.label ?? '',
      flavour: selectedFlavour?.label ?? '',
      message: message.slice(0, MAX_MSG),
    });
    navigate(`/order?${params.toString()}`);
    onClose();
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
        variants={backdropVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        <div className="absolute inset-0 bg-brown-900/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          className="relative z-10 w-full max-w-lg bg-surface rounded-3xl shadow-xl border border-border p-6"
          variants={modalVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          role="dialog"
          aria-modal="true"
          aria-label={`Configure ${cake.name}`}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-text-muted hover:text-text-primary"
            aria-label="Close"
          >✕</button>

          <h2 className="font-display text-2xl text-text-primary mb-6">{cake.name}</h2>

          {/* Sizes */}
          {options?.sizes && options.sizes.length > 0 && (
            <div className="mb-5">
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Size</p>
              <div className="flex flex-wrap gap-2">
                {options.sizes.map((s) => (
                  <button
                    key={s.label}
                    onClick={() => setSelectedSize(s)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-sans border transition-colors ${
                      selectedSize?.label === s.label
                        ? 'bg-accent text-cream-50 border-accent'
                        : 'border-border text-text-secondary hover:border-accent'
                    }`}
                  >
                    {s.label}
                    {s.price_addition > 0 && <span className="ml-1 text-xs opacity-70">+£{s.price_addition}</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Flavours */}
          {options?.flavours && options.flavours.length > 0 && (
            <div className="mb-5">
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted mb-2">Flavour</p>
              <div className="flex flex-wrap gap-2">
                {options.flavours.map((f) => (
                  <button
                    key={f.label}
                    disabled={!f.available}
                    onClick={() => setSelectedFlavour(f)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-sans border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      selectedFlavour?.label === f.label
                        ? 'bg-accent text-cream-50 border-accent'
                        : 'border-border text-text-secondary hover:border-accent'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message */}
          <div className="mb-6">
            <div className="flex justify-between mb-1">
              <p className="text-xs font-sans font-semibold uppercase tracking-widest text-text-muted">
                Message on cake <span className="normal-case font-normal">(optional)</span>
              </p>
              <span className={`text-xs tabular-nums ${message.length >= MAX_MSG ? 'text-red-500' : 'text-text-muted'}`}>
                {message.length}/{MAX_MSG}
              </span>
            </div>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG))}
              placeholder="e.g. Happy Birthday Sarah!"
              maxLength={MAX_MSG}
              className="w-full h-10 px-3 rounded-xl border border-border bg-background text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {/* Total + CTA */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-text-muted">Total</p>
              <p className="font-display text-3xl text-text-primary">£{totalPrice.toFixed(2)}</p>
            </div>
            <Button size="md" onClick={handleOrder} magnetic>
              Proceed to order →
            </Button>
          </div>

          {options?.lead_time_hours && (
            <p className="text-xs text-text-muted mt-3 text-center">
              ⏱ {options.lead_time_hours} hours' notice required
            </p>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}

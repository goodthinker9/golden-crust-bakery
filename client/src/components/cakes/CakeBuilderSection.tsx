import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import type { Product, CakeSize, CakeFlavour } from '@/types/api';
import { cakeCutout, shortCakeName } from './cakeData';

interface CakeBuilderSectionProps {
  cakes: Product[];
  activeCake: Product | null;
  activeSize: CakeSize | null;
  activeFlavour: CakeFlavour | null;
  message: string;
  total: number;
  noticeHours: number;
  onSelectCake: (cake: Product) => void;
  onSelectSize: (size: CakeSize) => void;
  onSelectFlavour: (flavour: CakeFlavour) => void;
  onMessageChange: (value: string) => void;
  onOrder: () => void;
}

const MAX_MESSAGE = 30;
const EASE = [0.19, 1, 0.22, 1] as const;

export function CakeBuilderSection({
  cakes,
  activeCake,
  activeSize,
  activeFlavour,
  message,
  total,
  noticeHours,
  onSelectCake,
  onSelectSize,
  onSelectFlavour,
  onMessageChange,
  onOrder,
}: CakeBuilderSectionProps) {
  const reduce = useReducedMotion();
  const options = activeCake?.cake_options;
  const activeIndex = activeCake ? cakes.findIndex((c) => c.id === activeCake.id) : 0;

  return (
    <section className="cake-build" id="build">
      <div className="cake-build__inner">
        <div className="cake-build__left">
          <p className="section-eyebrow">Step one — choose the cake</p>
          <h2 className="cakes-title">
            Tell us the day.<br />
            <span className="cakes-mark">We bake the cake.</span>
          </h2>

          <div className="cake-build__list" role="list">
            {cakes.map((cake, i) => {
              const active = cake.id === activeCake?.id;
              return (
                <button
                  key={cake.id}
                  type="button"
                  role="listitem"
                  aria-pressed={active}
                  onClick={() => onSelectCake(cake)}
                  className={`cake-build__row ${active ? 'cake-build__row--on' : ''}`}
                >
                  <span className="cake-build__row-num">0{i + 1}</span>
                  <span className="cake-build__row-name">{shortCakeName(cake.name)}</span>
                  <span className="cake-build__row-price">from £{cake.price.toFixed(2)}</span>
                  <span className="cake-build__row-arrow" aria-hidden>→</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="cake-build__stage">
          <span className="cake-build__glow" aria-hidden />
          <AnimatePresence mode="wait">
            {activeCake && (
              <m.img
                key={activeCake.id}
                className="cake-build__photo"
                src={cakeCutout(activeCake.slug, activeIndex)}
                alt={activeCake.name}
                width={900}
                height={900}
                loading="lazy"
                decoding="async"
                initial={reduce ? false : { opacity: 0, y: 22, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.45, ease: EASE }}
              />
            )}
          </AnimatePresence>
          {activeCake && (
            <p className="cake-build__note">
              <span aria-hidden>↳</span> {shortCakeName(activeCake.name)} · baked on the day
            </p>
          )}
        </div>

        <div className="cake-build__panel">
          <div className="cake-builder">
            <h3 className="cake-builder__title">Build your order</h3>

            {activeCake ? (
              <>
                <p className="cake-builder__name">{activeCake.name}</p>
                {activeCake.description && (
                  <p className="cake-builder__desc">{activeCake.description}</p>
                )}

                {options?.sizes && options.sizes.length > 0 && (
                  <div className="cake-builder__field">
                    <span className="cake-builder__label">Size</span>
                    <div className="cake-builder__chips">
                      {options.sizes.map((size) => (
                        <button
                          key={size.label}
                          type="button"
                          onClick={() => onSelectSize(size)}
                          aria-pressed={activeSize?.label === size.label}
                          className={`cake-chip ${activeSize?.label === size.label ? 'cake-chip--active' : ''}`}
                        >
                          {size.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {options?.flavours && options.flavours.length > 0 && (
                  <div className="cake-builder__field">
                    <span className="cake-builder__label">Sponge &amp; filling</span>
                    <div className="cake-builder__chips">
                      {options.flavours.map((flavour) => (
                        <button
                          key={flavour.label}
                          type="button"
                          disabled={!flavour.available}
                          onClick={() => onSelectFlavour(flavour)}
                          aria-pressed={activeFlavour?.label === flavour.label}
                          className={`cake-chip ${activeFlavour?.label === flavour.label ? 'cake-chip--active' : ''} disabled:opacity-30`}
                        >
                          {flavour.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="cake-builder__field">
                  <div className="flex justify-between items-baseline">
                    <span className="cake-builder__label">Message on the cake</span>
                    <span className={`text-2xs tabular-nums ${message.length >= MAX_MESSAGE ? 'text-red-500' : 'text-text-muted'}`}>
                      {MAX_MESSAGE - message.length} left
                    </span>
                  </div>
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => onMessageChange(e.target.value.slice(0, MAX_MESSAGE))}
                    placeholder="Happy birthday, Ada"
                    maxLength={MAX_MESSAGE}
                    aria-label="Message to write on the cake"
                    className="cake-builder__input"
                  />
                </div>

                <div className="cake-builder__footer">
                  <div>
                    <p className="cake-builder__total-label">Your cake</p>
                    <p className="cake-builder__total tabular-nums">£{total.toFixed(2)}</p>
                    <p className="cake-builder__total-note">{noticeHours} hours&apos; notice</p>
                  </div>
                </div>

                <button type="button" className="cake-builder__cta" onClick={onOrder}>
                  Add to order <span aria-hidden>→</span>
                </button>
              </>
            ) : (
              <p className="cake-builder__desc">Choose a cake to start.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

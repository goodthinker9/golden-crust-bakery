import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import type { Product } from '@/types/api';
import { cakeCutout, shortCakeName } from './cakeData';

interface CakeGalleryProps {
  cakes: Product[];
  activeId?: string;
  onOrder: (cake: Product) => void;
}

const EASE = [0.19, 1, 0.22, 1] as const;

export function CakeGallery({ cakes, activeId, onOrder }: CakeGalleryProps) {
  const reduce = useReducedMotion();

  return (
    <section className="cake-gallery" id="gallery">
      <header className="cake-gallery__head">
        <div>
          <p className="section-eyebrow">Cake 01 — 0{cakes.length}</p>
          <h2 className="cakes-title">
            {cakes.length === 1 ? 'One cake.' : 'Every cake.'}<br />
            <span className="cakes-mark">Baked the day you need it.</span>
          </h2>
        </div>
        <p className="cake-gallery__note">
          No freezers, no next-day stock. Each cake is mixed, baked, filled and
          finished in the branch kitchen on the morning of collection.
        </p>
      </header>

      <div className="cake-rows">
        {cakes.map((cake, i) => {
          const options = cake.cake_options;
          const active = cake.id === activeId;
          const cutout = cakeCutout(cake.slug, i);

          return (
            <article
              key={cake.id}
              className={`cake-row ${active ? 'cake-row--on' : ''}`}
            >
              <m.div
                className="cake-row__art"
                initial={reduce ? false : { opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <span className="cake-row__glow" aria-hidden />
                <img
                  className="cake-row__photo"
                  src={cutout}
                  alt={cake.name}
                  width={900}
                  height={900}
                  loading="lazy"
                  decoding="async"
                />
                {cake.is_vegan && <span className="cake-row__tag">Plant-based</span>}
              </m.div>

              <m.div
                className="cake-row__copy"
                initial={reduce ? false : { opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, delay: 0.08, ease: EASE }}
              >
                <p className="cake-row__index">Cake 0{i + 1}</p>
                <h3 className="cake-row__title">{cake.name}</h3>
                {cake.description && (
                  <p className="cake-row__desc">{cake.description}</p>
                )}

                <dl className="cake-row__specs">
                  {options?.sizes && options.sizes.length > 0 && (
                    <div>
                      <dt>Size</dt>
                      <dd>{options.sizes.map((s) => s.label).join(' · ')}</dd>
                    </div>
                  )}
                  {options?.flavours && options.flavours.length > 0 && (
                    <div>
                      <dt>Filling</dt>
                      <dd>
                        {options.flavours.filter((f) => f.available).map((f) => f.label).join(' · ')}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Notice</dt>
                    <dd>{options?.lead_time_hours ?? 48} hours</dd>
                  </div>
                  <div>
                    <dt>From</dt>
                    <dd>£{cake.price.toFixed(2)}</dd>
                  </div>
                </dl>

                <div className="cake-row__actions">
                  <button
                    type="button"
                    className="cakes-btn cakes-btn--dark cakes-btn--sm"
                    onClick={() => onOrder(cake)}
                  >
                    Order {shortCakeName(cake.name).toLowerCase()}
                  </button>
                  <Link className="cake-row__link" to={`/cakes/${cake.slug}`}>
                    Full details <span aria-hidden>→</span>
                  </Link>
                </div>
              </m.div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import type { Product } from '@/types/api';
import { drinkNotes, roastStrength } from './coffeeData';

const EASE = [0.19, 1, 0.22, 1] as const;

interface CoffeeBarProps {
  coffees: Product[];
  isLoading: boolean;
  onBuyBeans: () => void;
}

function BrewGuide() {
  const [cups, setCups] = useState(2);
  const dose = cups * 15;
  const water = dose * 16;
  const minutes = 3 + Math.floor((cups - 1) / 3);
  const seconds = ((cups - 1) % 3) * 20;

  return (
    <div className="cof-guide">
      <div className="cof-guide__head">
        <h3 className="cof-guide__title">Brew guide</h3>
        <p className="cof-guide__sub">Filter, 1:16, medium grind</p>
      </div>

      <div className="cof-guide__cups">
        <span className="cof-guide__cups-label">Cups</span>
        <div className="cof-guide__cup-row" role="group" aria-label="Number of cups">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setCups(n)}
              aria-pressed={cups === n}
              aria-label={`${n} cup${n > 1 ? 's' : ''}`}
              className={`cof-guide__cup ${cups === n ? 'cof-guide__cup--on' : ''}`}
            >
              <span aria-hidden>☕</span>
            </button>
          ))}
        </div>
      </div>

      <dl className="cof-guide__nums" aria-live="polite">
        <div>
          <dt>Coffee</dt>
          <dd>{dose} g</dd>
        </div>
        <div>
          <dt>Water</dt>
          <dd>{water} ml</dd>
        </div>
        <div>
          <dt>Ratio</dt>
          <dd>1:16</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>
            {minutes}:{String(seconds).padStart(2, '0')}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function CoffeeBar({ coffees, isLoading, onBuyBeans }: CoffeeBarProps) {
  const reduce = useReducedMotion();

  return (
    <section className="cof-bar">
      <div className="cof-bar__inner">
        <m.div
          className="cof-bar__collage"
          initial={reduce ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: EASE }}
        >
          <img
            className="cof-bar__photo cof-bar__photo--main"
            src="/images/coffee/cup.webp"
            alt="A flat white in a dark stoneware cup"
            width={900}
            height={900}
            loading="lazy"
            decoding="async"
          />
          <img
            className="cof-bar__photo cof-bar__photo--inset"
            src="/images/coffee/pour-over.webp"
            alt=""
            aria-hidden="true"
            width={1400}
            height={933}
            loading="lazy"
            decoding="async"
          />
          <span className="cof-bar__stamp">Ground to order<br />on the counter</span>
        </m.div>

        <div className="cof-bar__content">
          <p className="cof-eyebrow cof-eyebrow--dark">
            <span className="cof-dot" aria-hidden />
            09:15 — At the bar
          </p>
          <h2 className="cof-bar__title">
            Four drinks.<br />
            <span className="cof-gold">Pulling now.</span>
          </h2>
          <p className="cof-bar__desc">
            The same beans we bag, pulled and poured at the bar every morning.
            Pick a drink, or take a bag home.
          </p>
          <button type="button" className="cof-btn cof-btn--gold cof-btn--sm" onClick={onBuyBeans}>
            Order beans <span aria-hidden>→</span>
          </button>

          <div className="cof-cards">
            {isLoading && coffees.length === 0
              ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="cof-card cof-card--skeleton" />)
              : coffees.slice(0, 4).map((coffee, i) => {
                  const notes = drinkNotes(coffee.slug, coffee.tags);
                  const strength = roastStrength(coffee.slug);
                  const tag = coffee.tags.find((t) => !['coffee', 'vegan', 'morning', 'seasonal'].includes(t));
                  return (
                    <m.article
                      key={coffee.id}
                      className="cof-card"
                      initial={reduce ? false : { opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
                    >
                      <header className="cof-card__head">
                        <h3 className="cof-card__name">{coffee.name}</h3>
                        <span className="cof-card__tag">{tag ?? (coffee.is_vegan ? 'Plant-based' : 'On the bar')}</span>
                      </header>

                      <ul className="cof-card__notes">
                        {notes.map((note) => (
                          <li key={note}>{note}</li>
                        ))}
                      </ul>

                      <div className="cof-card__scale">
                        <span>Roast</span>
                        <span className="cof-card__dots" aria-hidden>
                          {Array.from({ length: 5 }).map((_, dot) => (
                            <i key={dot} className={dot < strength ? 'is-on' : ''} />
                          ))}
                        </span>
                      </div>

                      <div className="cof-card__foot">
                        <Link to={`/coffee/${coffee.slug}`} className="cof-card__link">
                          See the coffee <span aria-hidden>→</span>
                        </Link>
                        <span className="cof-card__price">£{coffee.price.toFixed(2)}</span>
                      </div>
                    </m.article>
                  );
                })}
          </div>

          <BrewGuide />
        </div>
      </div>
    </section>
  );
}

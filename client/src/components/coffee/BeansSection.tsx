import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  BEANS,
  ROAST_FILTERS,
  ROAST_LABELS,
  WEIGHTS,
  ROAST_LEVELS,
  NOTE_DOTS,
  GRINDS,
  GRIND_LABELS,
  type RoastFilter,
  type Weight,
  type Grind,
} from './coffeeData';

const EASE = [0.19, 1, 0.22, 1] as const;

const GRIND_WORDS: Record<Grind, string> = {
  whole: 'Whole',
  espresso: 'Espresso',
  filter: 'Filter',
};

export function BeansSection() {
  const reduce = useReducedMotion();
  const [roast, setRoast] = useState<RoastFilter>('all');
  const [weight, setWeight] = useState<Weight>('250g');
  const [grind, setGrind] = useState<Grind>('whole');

  const bags = BEANS.filter((bag) => roast === 'all' || bag.roast === roast);

  return (
    <section className="cof-beans" id="beans">
      <div className="cof-beans__inner">
        <div className="cof-beans__head">
          <div className="cof-beans__intro">
            <p className="cof-eyebrow cof-eyebrow--pill">
              <span className="cof-dot" aria-hidden />
              09:00 — Beans
            </p>
            <h2 className="cof-beans__title">
              Take a bag<br />
              <span className="cof-marker">home.</span>
            </h2>
            <p className="cof-beans__desc">
              The same coffee we pour, roasted on Tuesday and ground the way you
              brew it.
            </p>
          </div>

          <div className="cof-filters">
            <div className="cof-filter">
              <span className="cof-filter__label">Grind</span>
              <div className="cof-filter__row" role="group" aria-label="Choose a grind">
                {GRINDS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGrind(option)}
                    aria-pressed={grind === option}
                    className={`cof-pill ${grind === option ? 'cof-pill--on' : ''}`}
                  >
                    {GRIND_WORDS[option]}
                  </button>
                ))}
              </div>
            </div>

            <div className="cof-filter">
              <span className="cof-filter__label">Bag</span>
              <div className="cof-filter__row" role="group" aria-label="Choose bag weight">
                {WEIGHTS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setWeight(option)}
                    aria-pressed={weight === option}
                    className={`cof-pill ${weight === option ? 'cof-pill--on' : ''}`}
                  >
                    {option === '250g' ? '250 g' : '1 kg'}
                  </button>
                ))}
              </div>
            </div>

            <div className="cof-filter">
              <span className="cof-filter__label">Roast</span>
              <div className="cof-filter__row" role="group" aria-label="Filter by roast">
                {ROAST_FILTERS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setRoast(option)}
                    aria-pressed={roast === option}
                    className={`cof-pill ${roast === option ? 'cof-pill--on' : ''}`}
                  >
                    {ROAST_LABELS[option]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <m.div className="cof-bags" layout={!reduce}>
          <AnimatePresence mode="popLayout" initial={false}>
            {bags.map((bag, i) => (
              <m.article
                key={bag.slug}
                layout={!reduce}
                className="cof-bag"
                initial={reduce ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -12 }}
                transition={{ duration: 0.4, delay: reduce ? 0 : i * 0.05, ease: EASE }}
              >
                <div className="cof-bag__art">
                  <img
                    src={bag.image}
                    alt=""
                    width={460}
                    height={815}
                    loading="lazy"
                    decoding="async"
                    aria-hidden
                  />

                  <div className="cof-bag__tag">
                    <img
                      className="cof-bag__photo"
                      src={bag.photo}
                      alt=""
                      width={420}
                      height={420}
                      loading="lazy"
                      decoding="async"
                    />

                    <div className="cof-bag__label">
                      <span className="cof-bag__brand">Golden Crust</span>
                      <h3 className="cof-bag__name">{bag.name}</h3>
                      <p className="cof-bag__origin">{bag.origin}</p>

                      <ul className="cof-bag__notes">
                        {bag.notes.map((note, n) => (
                          <li key={note}>
                            <i
                              aria-hidden
                              style={{ background: NOTE_DOTS[n % NOTE_DOTS.length] }}
                            />
                            {note}
                          </li>
                        ))}
                      </ul>

                      <div className="cof-bag__roast">
                        <span>Roast</span>
                        <span className="cof-bag__track" aria-hidden>
                          <i style={{ width: `${ROAST_LEVELS[bag.roast].fill * 100}%` }} />
                        </span>
                        <span className="cof-bag__roast-word">
                          {ROAST_LEVELS[bag.roast].word}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="cof-bag__price">
                  <strong>£{bag.price[weight].toFixed(2)}</strong>
                  <span>
                    {weight === '250g' ? '250 g' : '1 kg'} ·{' '}
                    {GRIND_LABELS[grind].toLowerCase()}
                  </span>
                </div>

                <Link to="/contact" className="cof-bag__cta">
                  Order beans
                  <span aria-hidden>→</span>
                </Link>
              </m.article>
            ))}
          </AnimatePresence>
        </m.div>

        <p className="cof-beans__note">
          Bags are filled at the counter. Order one and we hold it for 48 hours.
          Tell us the grind and we bag it ready for your brewer.
        </p>
      </div>
    </section>
  );
}

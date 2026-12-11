import { m, useReducedMotion, type MotionStyle } from 'framer-motion';
import { COUNTER_NOTES, noteAverage } from './locationsData';

function Stars({ rating }: { rating: number }) {
  return (
    <p className="loc-note__stars" aria-label={`${rating} out of 5 stars`}>
      <span aria-hidden>{'★'.repeat(rating)}</span>
      <span aria-hidden className="loc-note__stars-off">
        {'★'.repeat(5 - rating)}
      </span>
    </p>
  );
}

export function CounterNotes() {
  const reduce = useReducedMotion();
  const average = noteAverage(COUNTER_NOTES);

  return (
    <section className="loc-notes">
      <div className="loc-notes__inner">
        <div className="loc-notes__head">
          <div>
            <p className="loc-eyebrow">
              <span className="loc-dot" aria-hidden />
              What people say
            </p>
            <h2 className="loc-notes__title">
              Notes left
              <br />
              <span className="loc-marker">on the counter.</span>
            </h2>
          </div>

          <div className="loc-notes__aside">
            <p>
              Nobody asked for these. People write them on napkins and leave them by
              the till. We keep the good ones.
            </p>
            <p className="loc-notes__rating">
              <b>{average.toFixed(1)}</b>
              <span className="loc-notes__stars" aria-hidden>
                ★★★★★
              </span>
              <span>{COUNTER_NOTES.length} notes</span>
            </p>
          </div>
        </div>

        <div className="loc-notes__wall">
          {COUNTER_NOTES.map((note, index) => (
            <m.article
              key={note.id}
              className="loc-note"
              style={
                {
                  '--note-offset': `${note.offset}rem`,
                  rotate: reduce ? note.rotate : undefined,
                } as unknown as MotionStyle
              }
              initial={reduce ? false : { opacity: 0, y: 26, rotate: note.rotate }}
              whileInView={
                reduce ? undefined : { opacity: 1, y: 0, rotate: note.rotate }
              }
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: index * 0.06, ease: [0.19, 1, 0.22, 1] }}
              whileHover={reduce ? undefined : { rotate: 0, y: -6 }}
            >
              <Stars rating={note.rating} />
              <p className="loc-note__quote">“{note.quote}”</p>
              <p className="loc-note__author">
                — {note.author} · {note.shop}
              </p>
              <div className="loc-note__product">
                <img
                  src={note.image}
                  alt=""
                  width={96}
                  height={80}
                  loading="lazy"
                  decoding="async"
                />
                <p>
                  <span>Cake</span>
                  <strong>{note.product}</strong>
                </p>
              </div>
            </m.article>
          ))}
        </div>
      </div>
    </section>
  );
}

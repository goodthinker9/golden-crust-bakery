import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';

export function JournalCta() {
  const reduce = useReducedMotion();

  return (
    <m.section
      className="jrn-cta"
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ duration: 0.5, ease: [0.19, 1, 0.22, 1] }}
    >
      <h2 className="jrn-cta__title">Reading makes you hungry.</h2>
      <Link to="/menu" className="jrn-cta__button">
        See today&rsquo;s menu
        <span aria-hidden>→</span>
      </Link>
    </m.section>
  );
}

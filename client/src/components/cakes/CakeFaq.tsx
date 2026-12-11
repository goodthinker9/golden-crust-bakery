import { useState } from 'react';
import { Link } from 'react-router-dom';
import { m, useReducedMotion } from 'framer-motion';
import { Accordion } from '@/components/ui/Accordion';
import { Tag } from '@/components/ui/Tag';
import { FAQ_CAKE_IMAGE, FAQ_PASTRY_IMAGE } from './cakeData';

const FAQS = [
  {
    id: 'notice',
    category: 'ordering',
    question: 'How far ahead should I order a cake?',
    answer:
      'Most cakes need 48 hours. The salted caramel drip needs 72 hours because the layers settle overnight before we finish it. If your date is close, call the branch: we sometimes have room.',
  },
  {
    id: 'collect',
    category: 'collection',
    question: 'Can I collect on the same day?',
    answer:
      'No. Cakes are baked to order, so we need the notice above. They are boxed and ready from opening time on the day you choose.',
  },
  {
    id: 'message',
    category: 'ordering',
    question: 'How many letters fit on the cake?',
    answer:
      'Up to 30 letters in piped chocolate or cream. Longer messages work better on a small card that we add to the box.',
  },
  {
    id: 'sizes',
    category: 'ordering',
    question: 'How many people does each size serve?',
    answer:
      'A 6" cake serves 8, an 8" serves 12, and a 10" serves 20. For a wedding or a big table, order two cakes in different flavours instead of one giant one.',
  },
  {
    id: 'dietary',
    category: 'dietary',
    question: 'Do you make gluten-free or vegan cakes?',
    answer:
      'The vegan chocolate fudge cake is plant-based. We do not make gluten-free cakes: the kitchen handles flour all day, so we cannot promise a coeliac-safe bake.',
  },
  {
    id: 'allergens',
    category: 'dietary',
    question: 'Can you leave out nuts or dairy?',
    answer:
      'We can leave out nuts as a decoration. We cannot remove dairy or eggs from a sponge. Every cake lists its allergens on its own page.',
  },
  {
    id: 'changes',
    category: 'collection',
    question: 'Can I change or cancel my order?',
    answer:
      'You can change size or message up to 24 hours before collection. Cancel before we bake and we refund you in full. After baking starts, the cake is yours.',
  },
  {
    id: 'events',
    category: 'collection',
    question: 'Do you deliver cakes?',
    answer:
      'No. Cakes are collected from the branch so we can hand them over, check the box and keep them cool on the way out.',
  },
];

const CATEGORIES = ['all', 'ordering', 'dietary', 'collection'] as const;

const LABELS: Record<(typeof CATEGORIES)[number], string> = {
  all: `All ${FAQS.length}`,
  ordering: 'Ordering',
  dietary: 'Dietary',
  collection: 'Collection',
};

export function CakeFaq() {
  const reduce = useReducedMotion();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const items = FAQS
    .filter((f) => category === 'all' || f.category === category)
    .map(({ id, question, answer }) => ({ id, question, answer }));

  return (
    <section className="cake-faq">
      <div className="cake-faq__inner">
        <div className="cake-faq__intro">
          <p className="section-eyebrow">Good to know</p>
          <h2 className="cakes-title">
            Before you<br />
            <span className="cakes-mark">come by.</span>
          </h2>
          <p className="cake-faq__desc">
            The short answers about notice, sizes and collection. Anything else,
            write to us and we will answer the same day.
          </p>

          <div className="cake-faq__art">
            <img
              className="cake-faq__cutout cake-faq__cutout--main"
              src={FAQ_CAKE_IMAGE}
              alt=""
              aria-hidden="true"
              width={900}
              height={641}
              loading="lazy"
              decoding="async"
            />
            <m.img
              className="cake-faq__cutout cake-faq__cutout--small"
              src={FAQ_PASTRY_IMAGE}
              alt=""
              aria-hidden="true"
              width={817}
              height={866}
              loading="lazy"
              decoding="async"
              initial={reduce ? false : { opacity: 0, y: 20, rotate: -12 }}
              whileInView={{ opacity: 1, y: 0, rotate: -8 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}
            />
            <span className="cake-faq__sticker">Baked this morning</span>
          </div>

          <p className="cake-faq__note">
            Still deciding? <Link to="/contact">Write to the bakery <span aria-hidden>→</span></Link>
          </p>
        </div>

        <div className="cake-faq__content">
          <div className="cake-faq__filters" role="group" aria-label="Filter cake questions">
            {CATEGORIES.map((cat) => (
              <Tag
                key={cat}
                label={LABELS[cat]}
                active={category === cat}
                onClick={() => setCategory(cat)}
              />
            ))}
          </div>
          <Accordion items={items} allowMultiple className="cake-faq__accordion" />
        </div>
      </div>
    </section>
  );
}

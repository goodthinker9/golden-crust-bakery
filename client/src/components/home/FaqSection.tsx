import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Accordion } from '@/components/ui/Accordion';
import { Tag } from '@/components/ui/Tag';
import { m } from 'framer-motion';

const FAQS = [
  {
    id: 'ordering',
    category: 'ordering',
    question: 'How far ahead do I need to order a celebration cake?',
    answer: 'Most cakes require at least 48 hours\' notice. More complex designs — multiple tiers, detailed decorations — need 72 hours. Contact us to discuss your specific cake.',
  },
  {
    id: 'preorder',
    category: 'ordering',
    question: 'Can I pre-order bread and pastries?',
    answer: 'Yes. Use the pre-order section of this page, or place an order through the Order page. Pre-orders are available for next-day pickup from any of our three branches.',
  },
  {
    id: 'deposit',
    category: 'ordering',
    question: 'Is a deposit required for celebration cakes?',
    answer: 'We ask for a 50% deposit to confirm your cake booking. The remaining 50% is paid on collection. Deposits are non-refundable within 24 hours of the pickup date.',
  },
  {
    id: 'vegan',
    category: 'dietary',
    question: 'Which items are vegan?',
    answer: 'Our vegan options are labelled on the menu. They include the Seeded Rye Loaf, Focaccia, Vegan Chocolate Fudge Cake, Oat Latte, Filter Coffee, Matcha Latte, and Roasted Veg Tartine. We\'re adding more options each season.',
  },
  {
    id: 'allergens',
    category: 'dietary',
    question: 'How do you handle allergens?',
    answer: 'We bake gluten, dairy, eggs, and nuts in our kitchens every day. While we take precautions, we cannot guarantee a fully allergen-free environment. Each product page lists its allergens. If you have a severe allergy, please speak to a member of staff before ordering.',
  },
  {
    id: 'gluten-free',
    category: 'dietary',
    question: 'Do you have gluten-free options?',
    answer: 'We don\'t currently offer dedicated gluten-free baked goods. Our kitchen handles significant quantities of flour daily, so we can\'t safely cater for coeliacs.',
  },
  {
    id: 'catering',
    category: 'events',
    question: 'Do you cater for events?',
    answer: 'Yes — Shoreditch is our events-focused branch. We cater for office breakfasts, private events, launches, and weddings. Send us a message via the Contact page and we\'ll come back to you within 24 hours.',
  },
  {
    id: 'wholesale',
    category: 'events',
    question: 'Can I buy wholesale?',
    answer: 'We supply a small number of cafés and restaurants in London. Wholesale enquiries should go through our Contact page. We\'re selective — we only supply places that will treat the bread well.',
  },
];

const CATEGORIES = ['all', 'ordering', 'dietary', 'events'];

const CATEGORY_LABELS: Record<string, string> = {
  all: `All ${FAQS.length}`,
  ordering: `Ordering ${FAQS.filter(f => f.category === 'ordering').length}`,
  dietary: `Dietary ${FAQS.filter(f => f.category === 'dietary').length}`,
  events: `Events ${FAQS.filter(f => f.category === 'events').length}`,
};

export default function FaqSection() {
  const [activeCategory, setActiveCategory] = useState('all');

  const filtered = FAQS.filter((f) => activeCategory === 'all' || f.category === activeCategory);

  return (
    <section className="faq-section">
      <div className="faq-section__layout">
        <div className="faq-section__intro">
          <p className="section-eyebrow mb-3">Good to know</p>
          <h2 className="section-title">
            Before you<br /><em>come by.</em>
          </h2>
          <p className="faq-section__description">
            The short answers. For anything else, write to us.
          </p>
          <div className="faq-section__art">
            <m.img
              src="https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80"
              alt="Coffee prepared for the morning"
              width={800}
              height={600}
              loading="lazy"
              decoding="async"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            />
            <img
              src="/images/hero-croissant.webp"
              srcSet="/images/hero-croissant-480.webp 480w, /images/hero-croissant.webp 817w"
              sizes="(max-width: 480px) 70vw, 480px"
              alt=""
              width={817}
              height={866}
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="faq-section__note">
            <span>Still hungry?</span>
            <Link to="/contact">Write to the bakery <span aria-hidden>→</span></Link>
          </div>
        </div>

        <div className="faq-section__content">
          <div className="faq-section__filters" role="group" aria-label="Filter FAQ by category">
            {CATEGORIES.map((cat) => (
              <Tag
                key={cat}
                label={CATEGORY_LABELS[cat] ?? cat}
                active={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
              />
            ))}
          </div>
          <Accordion items={filtered} allowMultiple />
        </div>
      </div>
    </section>
  );
}

import { useState } from 'react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Accordion } from '@/components/ui/Accordion';
import { Tag } from '@/components/ui/Tag';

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
    <section className="bg-cream-100 dark:bg-brown-800 py-20 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <SectionHeader
          eyebrow="Good to know"
          title={<>Before you<br /><em>come by.</em></>}
          subtitle="The short answers. For anything else, write to us."
          align="center"
          className="mb-10"
        />

        {/* Category filter chips with counts */}
        <div className="flex flex-wrap gap-2 justify-center mb-8" role="group" aria-label="Filter FAQ by category">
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
    </section>
  );
}

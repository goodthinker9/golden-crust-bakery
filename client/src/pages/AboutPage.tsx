import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { SEO } from '@/components/ui/SEO';
import { EditorialPageHero } from '@/components/layout/EditorialPageHero';
import { PageTransition } from '@/components/layout/PageTransition';
import { Button } from '@/components/ui/Button';

export default function AboutPage() {
  return (
    <PageTransition>
      <SEO
        title="Our story"
        path="/about"
        description="How Golden Crust grew from one Marylebone counter to three London bakeries — and why every loaf still starts the day before."
      />
      <EditorialPageHero
        eyebrow="Our story · Since 2015"
        title={<>Good things <em>take time.</em></>}
        description="Golden Crust began as a single counter in Marylebone. Today, the same simple idea guides all three of our London kitchens: use the best ingredients, give them enough time, and get out of the way."
        image="https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1400&q=85"
        imageAlt="Freshly baked pastries cooling in the bakery"
        stamp="Made before sunrise"
        stampDetail="London, every morning"
        primaryAction={{ label: "Find a bakery", to: "/locations" }}
        secondaryAction={{ label: "Explore the menu", to: "/menu" }}
      />

      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">A slower kind of bakery</p>
            <h2 className="max-w-lg font-display text-4xl leading-[0.98] text-text-primary md:text-5xl">
              The best ingredient is time.
            </h2>
          </div>
          <div className="max-w-2xl space-y-5 text-lg leading-relaxed text-text-secondary">
            <p>
              Our bread starts the day before it reaches the oven. Dough rests, flavours
              develop, and every bake gets the time it needs.
            </p>
            <p>
              From the first Marylebone counter to our kitchens across London, we still
              work by the same principle: make fewer things well, and make them fresh
              each morning.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-cream-100 px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Our way of doing things</p>
              <h2 className="font-display text-4xl leading-tight text-text-primary md:text-5xl">Small rituals, every day.</h2>
            </div>
            <p className="max-w-md text-text-secondary">A good morning is built from a hundred careful little decisions.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { number: '01', title: 'Start early', body: 'The ovens are warm before the neighbourhood wakes. We bake for the day ahead, not for the freezer.' },
              { number: '02', title: 'Give it time', body: 'Slow fermentation and patient hands let simple ingredients become something worth coming back for.' },
              { number: '03', title: 'Share it fresh', body: 'Every morning, our counters fill with bread, pastries, coffee and cakes made for the people around us.' },
            ].map((item, index) => (
              <motion.article
                key={item.number}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.55, delay: index * 0.1 }}
                className="rounded-3xl border border-cream-200 bg-background p-7 md:p-8"
              >
                <span className="mb-8 inline-flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 font-sans text-xs font-semibold text-brown-900">
                  {item.number}
                </span>
                <h3 className="mb-3 font-display text-2xl text-text-primary">{item.title}</h3>
                <p className="leading-relaxed text-text-secondary">{item.body}</p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-20 text-center sm:px-6">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">Come by in the morning</p>
        <h2 className="mx-auto max-w-2xl font-display text-4xl leading-tight text-text-primary md:text-5xl">
          We'll put the kettle on.
        </h2>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/locations"><Button>Find your nearest bakery</Button></Link>
          <Link to="/menu"><Button variant="outline">See what's baking</Button></Link>
        </div>
      </section>
    </PageTransition>
  );
}

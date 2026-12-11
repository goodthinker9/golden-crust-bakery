import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useCategories, useProducts } from '@/hooks/useProducts';
import { useBranchToday } from '@/hooks/useBranches';
import type { Category, Product, InventoryItem } from '@/types/api';

// Fallback transparent PNGs for "On the counter today" when no Supabase data
const DEMO_COUNTER = [
  { name: 'Butter croissant', price: 3.20, slug: 'butter-croissant', image: 'https://pngimg.com/uploads/croissant/croissant_PNG46700.png' },
  { name: 'Cardamom bun', price: 3.50, slug: 'cardamom-morning-bun', image: 'https://pngimg.com/uploads/bun/bun_PNG13725.png' },
  { name: 'Country sourdough', price: 6.50, slug: 'country-sourdough', image: 'https://pngimg.com/uploads/bread/bread_PNG2314.png' },
  { name: 'Strawberry layer cake', price: 6.80, slug: 'victoria-sponge-celebration', image: 'https://pngimg.com/uploads/cake/cake_PNG96960.png' },
];

export function MenuDropdown({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: categories = [] } = useCategories();
  const { data: allProducts = [] } = useProducts();
  const { data: inventory = [] } = useBranchToday('marylebone');

  const productsByCategory = (catId: string) =>
    (allProducts as Product[]).filter((p) => p.category_id === catId).slice(0, 3);

  const liveCounter = (inventory as InventoryItem[])
    .filter((i) => !i.sold_out_at && i.qty_left > 0 && i.products)
    .slice(0, 4);

  const counterItems = liveCounter.length > 0
    ? liveCounter.map((i) => ({
        name: i.products!.name,
        price: i.products!.price,
        slug: i.products!.slug,
        image: i.products!.image_url ?? '',
      }))
    : DEMO_COUNTER;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="mdd"
          initial={{ opacity: 0, y: -6, scaleY: 0.97 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          exit={{ opacity: 0, y: -6, scaleY: 0.97 }}
          transition={{ duration: 0.2, ease: [0.19, 1, 0.22, 1] }}
          style={{ transformOrigin: 'top center' }}
          role="menu"
          aria-label="Full menu"
        >
          {/* Top: eyebrow + "The whole menu" */}
          <div className="mdd__header">
            <span className="mdd__eyebrow">
              <span className="mdd__eyebrow-dot" aria-hidden />
              Made this morning
            </span>
            <Link to="/menu" onClick={onClose} className="mdd__whole-link">
              The whole menu →
            </Link>
          </div>

          {/* Divider */}
          <div className="mdd__divider" />

          {/* Category columns */}
          <div className="mdd__cols">
            {(categories as Category[]).slice(0, 6).map((cat) => (
              <div key={cat.id} className="mdd__col">
                <p className="mdd__col-head">{cat.name}</p>
                <ul className="mdd__col-list">
                  {productsByCategory(cat.id).map((p) => (
                    <li key={p.id}>
                      <Link to={`/menu/${p.slug}`} onClick={onClose} className="mdd__row">
                        <span className="mdd__row-name">{p.name.split(' ').slice(0, 2).join(' ')}</span>
                        <span className="mdd__row-dots" aria-hidden />
                        <span className="mdd__row-price">£{p.price.toFixed(2)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Divider */}
          <div className="mdd__divider" />

          {/* Bottom: on the counter today — round plate chips */}
          <div className="mdd__counter">
            <span className="mdd__eyebrow">
              <span className="mdd__eyebrow-dot" aria-hidden />
              On the counter today
            </span>
            <div className="mdd__chips">
              {counterItems.map((item) => (
                <Link
                  key={item.slug}
                  to={`/menu/${item.slug}`}
                  onClick={onClose}
                  className="mdd__chip"
                >
                  {/* Round plate — the food PNG floats on top */}
                  <div className="mdd__chip-plate">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="mdd__chip-food"
                      loading="lazy"
                      width={80}
                      height={60}
                    />
                  </div>
                  <span className="mdd__chip-name">{item.name}</span>
                  <span className="mdd__chip-price">£{item.price.toFixed(2)}</span>
                </Link>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

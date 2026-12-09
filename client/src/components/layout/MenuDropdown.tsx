import { Link } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { useCategories, useProducts } from '@/hooks/useProducts';
import { useBranchToday } from '@/hooks/useBranches';
import type { Category, Product, InventoryItem } from '@/types/api';

/**
 * "Menu" mega-dropdown — mirrors the Fika reference:
 * 'Made this morning' + 6 category columns (3 items each) +
 * 'On the counter today' with 4 live product thumbnails.
 */
export function MenuDropdown({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: categories = [] } = useCategories();
  const { data: allProducts = [] } = useProducts();
  const { data: inventory = [] } = useBranchToday('marylebone');

  const productsByCategory = (catId: string) =>
    (allProducts as Product[]).filter((p) => p.category_id === catId).slice(0, 3);

  const onCounter = (inventory as InventoryItem[])
    .filter((i) => !i.sold_out_at && i.qty_left > 0 && i.products)
    .slice(0, 4);

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="menu-dropdown"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: [0.19, 1, 0.22, 1] }}
          role="menu"
          aria-label="Menu categories"
        >
          <div className="menu-dropdown__inner">
            {/* Left: category columns */}
            <div className="menu-dropdown__cols">
              <p className="menu-dropdown__label">Made this morning</p>
              <div className="menu-dropdown__grid">
                {(categories as Category[]).slice(0, 6).map((cat) => (
                  <div key={cat.id} className="menu-dropdown__col">
                    <p className="menu-dropdown__col-name">{cat.name}</p>
                    <ul>
                      {productsByCategory(cat.id).map((p) => (
                        <li key={p.id}>
                          <Link
                            to={`/menu/${p.slug}`}
                            onClick={onClose}
                            className="menu-dropdown__item"
                          >
                            {p.name} <em>£{p.price.toFixed(2)}</em>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <Link
                to="/menu"
                onClick={onClose}
                className="menu-dropdown__all"
              >
                The whole menu →
              </Link>
            </div>

            {/* Right: on the counter today */}
            <div className="menu-dropdown__counter">
              <p className="menu-dropdown__label">On the counter today</p>
              <div className="menu-dropdown__thumbs">
                {onCounter.length > 0 ? onCounter.map((item) => (
                  <Link
                    key={item.id}
                    to={`/menu/${item.products!.slug}`}
                    onClick={onClose}
                    className="menu-dropdown__thumb"
                  >
                    <img
                      src={item.products!.image_url ?? ''}
                      alt={item.products!.name}
                      width={96}
                      height={96}
                      loading="lazy"
                      decoding="async"
                    />
                    <span className="menu-dropdown__thumb-name">{item.products!.name}</span>
                    <span className="menu-dropdown__thumb-price">£{item.products!.price.toFixed(2)}</span>
                  </Link>
                )) : (
                  <p className="menu-dropdown__empty">The counter is being laid.</p>
                )}
              </div>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

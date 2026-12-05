-- ============================================================
-- Golden Crust Bakery — Seed Data (Phase 2)
-- ============================================================
-- Run AFTER all migrations. Idempotent via ON CONFLICT DO NOTHING.

-- ────────────────────────────────────────────────────────────
-- Branches
-- ────────────────────────────────────────────────────────────
INSERT INTO public.branches (id, name, slug, address, phone, opens_at, closes_at, features, image_url, is_active)
VALUES
  (
    '11111111-0000-0000-0000-000000000001',
    'Golden Crust – Marylebone',
    'marylebone',
    '42 Chiltern Street, Marylebone, London W1U 7QJ',
    '+44 20 7123 4567',
    '07:00', '18:00',
    ARRAY['dine-in', 'takeaway', 'custom-cakes', 'wifi'],
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&q=80&ixid=gc-1',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000002',
    'Golden Crust – Shoreditch',
    'shoreditch',
    '78 Redchurch Street, Shoreditch, London E2 7DP',
    '+44 20 7234 5678',
    '08:00', '17:00',
    ARRAY['takeaway', 'events', 'catering'],
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=1200&q=80&ixid=gc-2',
    TRUE
  ),
  (
    '11111111-0000-0000-0000-000000000003',
    'Golden Crust – Notting Hill',
    'notting-hill',
    '15 Portobello Road, Notting Hill, London W11 2DY',
    '+44 20 7345 6789',
    '07:30', '18:30',
    ARRAY['dine-in', 'takeaway', 'custom-cakes', 'garden-seating'],
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1200&q=80&ixid=gc-3',
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Categories
-- ────────────────────────────────────────────────────────────
INSERT INTO public.categories (id, name, slug, description, display_order)
VALUES
  ('22222222-0000-0000-0000-000000000001', 'Bread & Loaves',      'bread',      'Handcrafted sourdoughs and specialty loaves baked fresh each morning.', 1),
  ('22222222-0000-0000-0000-000000000002', 'Pastries',            'pastries',   'Flaky, buttery pastries made with French-style laminated dough.', 2),
  ('22222222-0000-0000-0000-000000000003', 'Celebration Cakes',   'cakes',      'Custom-made cakes for every occasion, from wedding tiers to birthday smash.', 3),
  ('22222222-0000-0000-0000-000000000004', 'Coffee & Drinks',     'coffee',     'Single-origin espresso and seasonal drinks to pair with your bake.', 4),
  ('22222222-0000-0000-0000-000000000005', 'Sandwiches & Savoury','savoury',    'Freshly made sandwiches, quiches, and savoury bakes served from 11am.', 5),
  ('22222222-0000-0000-0000-000000000006', 'Treats & Biscuits',   'treats',     'Cookies, brownies, and biscuits for a little something sweet.', 6)
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Products (20 total)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.products
  (id, category_id, name, slug, description, price, image_url, allergens, tags, is_vegan, is_active)
VALUES
  -- Bread
  ('33333333-0000-0000-0000-000000000001',
   '22222222-0000-0000-0000-000000000001',
   'Country Sourdough', 'country-sourdough',
   'Our signature 24-hour cold-fermented country sourdough. Crackly crust, open crumb, mild tang. Each loaf is hand-scored.',
   6.50, 'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=800&q=80&ixid=gc-4',
   ARRAY['gluten'], ARRAY['signature','bestseller'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000002',
   '22222222-0000-0000-0000-000000000001',
   'Seeded Rye Loaf', 'seeded-rye',
   'Dense, nutty rye bread packed with sunflower, pumpkin and poppy seeds. High fibre, long shelf life.',
   5.80, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80&ixid=gc-5',
   ARRAY['gluten'], ARRAY['healthy'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000003',
   '22222222-0000-0000-0000-000000000001',
   'Focaccia al Rosmarino', 'focaccia-rosmarino',
   'Pillowy focaccia drizzled with Sicilian olive oil and fresh rosemary. Made fresh each day, available from 10am.',
   4.20, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80&ixid=gc-6',
   ARRAY['gluten'], ARRAY['vegan','seasonal'], TRUE, TRUE),

  -- Pastries
  ('33333333-0000-0000-0000-000000000004',
   '22222222-0000-0000-0000-000000000002',
   'Butter Croissant', 'butter-croissant',
   'Classic French croissant made with 84% AOP Charentes-Poitou butter. 72-hour lamination, 729 layers. Ready from 07:30.',
   3.20, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80&ixid=gc-7',
   ARRAY['gluten','dairy','eggs'], ARRAY['bestseller','morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000005',
   '22222222-0000-0000-0000-000000000002',
   'Pain au Chocolat', 'pain-au-chocolat',
   'Two Valrhona dark chocolate batons wrapped in our signature croissant dough. Ready from 07:30.',
   3.80, 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=800&q=80&ixid=gc-8',
   ARRAY['gluten','dairy','eggs','soya'], ARRAY['morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000006',
   '22222222-0000-0000-0000-000000000002',
   'Almond Croissant', 'almond-croissant',
   'Day-old croissant rebaked with frangipane and flaked almonds. Sticky, sweet, indulgent.',
   4.00, 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=800&q=80&ixid=gc-9',
   ARRAY['gluten','dairy','eggs','nuts'], ARRAY['morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000007',
   '22222222-0000-0000-0000-000000000002',
   'Cardamom Morning Bun', 'cardamom-morning-bun',
   'Swirled bun with cardamom sugar and orange zest, finished with pearl sugar. A weekend favourite.',
   3.50, 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80&ixid=gc-10',
   ARRAY['gluten','dairy','eggs'], ARRAY['seasonal','morning'], FALSE, TRUE),

  -- Cakes
  ('33333333-0000-0000-0000-000000000008',
   '22222222-0000-0000-0000-000000000003',
   'Victoria Sponge Celebration Cake', 'victoria-sponge-celebration',
   'Light vanilla sponge layered with strawberry jam and chantilly cream, finished with fresh strawberries. Serves 8–12.',
   52.00, 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80&ixid=gc-11',
   ARRAY['gluten','dairy','eggs'], ARRAY['celebration','bestseller'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000009',
   '22222222-0000-0000-0000-000000000003',
   'Salted Caramel Drip Cake', 'salted-caramel-drip',
   'Four-layer caramel sponge with salted caramel Swiss meringue buttercream and a glossy caramel drip. Serves 10–14.',
   68.00, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=800&q=80&ixid=gc-12',
   ARRAY['gluten','dairy','eggs'], ARRAY['celebration','premium'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000010',
   '22222222-0000-0000-0000-000000000003',
   'Vegan Chocolate Fudge Cake', 'vegan-chocolate-fudge',
   'Three-layer dark chocolate cake with ganache frosting and candied hazelnuts. Completely plant-based.',
   58.00, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800&q=80&ixid=gc-13',
   ARRAY['gluten','soya'], ARRAY['vegan','celebration'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000021',
   '22222222-0000-0000-0000-000000000003',
   'Lemon & Elderflower Layer Cake', 'lemon-elderflower',
   'Delicate lemon sponge with elderflower cream, lemon curd layers, and fresh edible flowers. Spring and summer only.',
   62.00, 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80&ixid=gc-14',
   ARRAY['gluten','dairy','eggs'], ARRAY['celebration','seasonal'], FALSE, TRUE),

  -- Coffee
  ('33333333-0000-0000-0000-000000000011',
   '22222222-0000-0000-0000-000000000004',
   'Flat White', 'flat-white',
   'Double ristretto with 150ml of steamed whole milk. Velvety, strong, deeply satisfying. Our best seller by volume.',
   3.50, 'https://images.unsplash.com/photo-1534687941688-651ccaafbff8?w=800&q=80&ixid=gc-15',
   ARRAY['dairy'], ARRAY['coffee','morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000012',
   '22222222-0000-0000-0000-000000000004',
   'Oat Latte', 'oat-latte',
   'Smooth espresso with Oatly barista oat milk. Naturally sweet, creamy and completely plant-based. Available iced.',
   4.00, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80&ixid=gc-16',
   ARRAY['oats'], ARRAY['coffee','vegan'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000013',
   '22222222-0000-0000-0000-000000000004',
   'Seasonal Filter Coffee', 'filter-coffee',
   'Hand-brewed V60 using our rotating single-origin roast. Ask us what''s on today.',
   3.00, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80&ixid=gc-17',
   ARRAY[]::TEXT[], ARRAY['coffee','vegan'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000022',
   '22222222-0000-0000-0000-000000000004',
   'Matcha Latte', 'matcha-latte',
   'Ceremonial-grade matcha from Uji, Japan, whisked with steamed oat milk. Earthy, grassy, comforting.',
   4.50, 'https://images.unsplash.com/photo-1534687941688-651ccaafbff8?w=800&q=80&ixid=gc-18',
   ARRAY['oats'], ARRAY['coffee','vegan','seasonal'], TRUE, TRUE),

  -- Savoury
  ('33333333-0000-0000-0000-000000000014',
   '22222222-0000-0000-0000-000000000005',
   'Ham & Comté Croissant', 'ham-comte-croissant',
   'Toasted croissant filled with slow-cooked ham hock and melted Comté. Served warm.',
   6.80, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80&ixid=gc-19',
   ARRAY['gluten','dairy','eggs'], ARRAY['lunch','savoury'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000015',
   '22222222-0000-0000-0000-000000000005',
   'Spinach & Feta Quiche', 'spinach-feta-quiche',
   'Buttery shortcrust tart with wilted spinach, feta and a silky egg custard. Vegetarian.',
   5.50, 'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=800&q=80&ixid=gc-20',
   ARRAY['gluten','dairy','eggs'], ARRAY['lunch','vegetarian'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000016',
   '22222222-0000-0000-0000-000000000005',
   'Roasted Veg & Hummus Tartine', 'veg-hummus-tartine',
   'Open sourdough with whipped hummus, roasted peppers, courgette and za''atar. Vegan.',
   7.20, 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=800&q=80&ixid=gc-21',
   ARRAY['gluten','sesame'], ARRAY['lunch','vegan'], TRUE, TRUE),

  -- Treats
  ('33333333-0000-0000-0000-000000000017',
   '22222222-0000-0000-0000-000000000006',
   'Brown Butter Chocolate Chip Cookie', 'choc-chip-cookie',
   'Giant cookie baked fresh every two hours. Brown butter, dark chocolate chunks, fleur de sel. Crispy outside, gooey in.',
   2.80, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&q=80&ixid=gc-22',
   ARRAY['gluten','dairy','eggs'], ARRAY['bestseller','snack'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000018',
   '22222222-0000-0000-0000-000000000006',
   'Tahini Blondie', 'tahini-blondie',
   'Dense, fudgy blondie swirled with tahini and finished with fleur de sel. Chewy, nutty, slightly salty.',
   3.20, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&q=80&ixid=gc-23',
   ARRAY['gluten','dairy','eggs','sesame'], ARRAY['snack'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000019',
   '22222222-0000-0000-0000-000000000006',
   'Vegan Peanut Butter Brownie', 'pb-brownie',
   'Fudgy dark chocolate brownie swirled with peanut butter. Completely dairy-free and equally indulgent.',
   3.20, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800&q=80&ixid=gc-24',
   ARRAY['gluten','peanuts','soya'], ARRAY['vegan','snack'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000020',
   '22222222-0000-0000-0000-000000000006',
   'Shortbread Fingers', 'shortbread-fingers',
   'Traditional Scottish shortbread: three ingredients, perfect every time. Crumbly, buttery, timeless.',
   2.00, 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&q=80&ixid=gc-25',
   ARRAY['gluten','dairy'], ARRAY['snack'], FALSE, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Cake options (4 cakes)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.cake_options (product_id, sizes, flavours, lead_time_hours)
VALUES
  (
    '33333333-0000-0000-0000-000000000008',
    '[{"label":"6\" (8 portions)","price_addition":0},{"label":"8\" (12 portions)","price_addition":18},{"label":"10\" (20 portions)","price_addition":38}]',
    '[{"label":"Vanilla","available":true},{"label":"Lemon","available":true},{"label":"Raspberry","available":true}]',
    48
  ),
  (
    '33333333-0000-0000-0000-000000000009',
    '[{"label":"6\" (8 portions)","price_addition":0},{"label":"8\" (12 portions)","price_addition":20},{"label":"10\" (20 portions)","price_addition":42}]',
    '[{"label":"Salted Caramel","available":true},{"label":"Chocolate","available":true}]',
    72
  ),
  (
    '33333333-0000-0000-0000-000000000010',
    '[{"label":"6\" (8 portions)","price_addition":0},{"label":"8\" (12 portions)","price_addition":18}]',
    '[{"label":"Dark Chocolate","available":true},{"label":"Mocha","available":true}]',
    48
  ),
  (
    '33333333-0000-0000-0000-000000000021',
    '[{"label":"6\" (8 portions)","price_addition":0},{"label":"8\" (12 portions)","price_addition":22},{"label":"10\" (20 portions)","price_addition":44}]',
    '[{"label":"Lemon & Elderflower","available":true},{"label":"Lemon & Lavender","available":true}]',
    48
  )
ON CONFLICT (product_id) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Branch inventory (today, fixed clock times so the demo works any time of day)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.branch_inventory (branch_id, product_id, date, qty_baked, qty_left, ready_at, sold_out_at)
VALUES
  -- Marylebone
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001', CURRENT_DATE, 12, 8,  CURRENT_DATE + TIME '06:30', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000003', CURRENT_DATE, 10, 7,  CURRENT_DATE + TIME '10:00', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000004', CURRENT_DATE, 40, 24, CURRENT_DATE + TIME '06:40', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000005', CURRENT_DATE, 30, 18, CURRENT_DATE + TIME '06:40', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000006', CURRENT_DATE, 20, 0,  CURRENT_DATE + TIME '06:40', CURRENT_DATE + TIME '08:50'),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000007', CURRENT_DATE, 20, 15, CURRENT_DATE + TIME '07:00', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000011', CURRENT_DATE, 50, 50, CURRENT_DATE + TIME '07:00', NULL),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000017', CURRENT_DATE, 60, 44, CURRENT_DATE + TIME '09:00', NULL),

  -- Shoreditch
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000004', CURRENT_DATE, 35, 20, CURRENT_DATE + TIME '08:30', NULL),
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000005', CURRENT_DATE, 25, 0,  CURRENT_DATE + TIME '08:30', CURRENT_DATE + TIME '10:15'),
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000011', CURRENT_DATE, 40, 40, CURRENT_DATE + TIME '08:00', NULL),
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000017', CURRENT_DATE, 60, 44, CURRENT_DATE + TIME '09:30', NULL),

  -- Notting Hill
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000003', CURRENT_DATE, 10, 7,  CURRENT_DATE + TIME '10:00', NULL),
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000004', CURRENT_DATE, 40, 32, CURRENT_DATE + TIME '07:00', NULL),
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000007', CURRENT_DATE, 20, 15, CURRENT_DATE + TIME '07:30', NULL),
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000012', CURRENT_DATE, 30, 30, CURRENT_DATE + TIME '07:30', NULL)
ON CONFLICT (branch_id, product_id, date) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Inventory for today + the next two days, so "Today's bake" is
-- never empty regardless of when the seed is run.
-- Cakes are made to order and are excluded from daily stock.
-- ────────────────────────────────────────────────────────────
INSERT INTO public.branch_inventory
  (branch_id, product_id, date, qty_baked, qty_left, ready_at, sold_out_at)
SELECT
  b.id,
  p.id,
  d::date,
  12 + (ABS(hashtext(p.slug)) % 18)                                   AS qty_baked,
  12 + (ABS(hashtext(p.slug)) % 18)
     - (ABS(hashtext(p.slug || b.slug)) % 7)                          AS qty_left,
  d::date + TIME '07:00'                                             AS ready_at,
  NULL
FROM public.branches b
CROSS JOIN public.products p
CROSS JOIN generate_series(CURRENT_DATE, CURRENT_DATE + 2, INTERVAL '1 day') AS d
WHERE b.is_active
  AND p.is_active
  AND p.category_id NOT IN (SELECT id FROM public.categories WHERE slug = 'cakes')
ON CONFLICT (branch_id, product_id, date) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Journal posts (6)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.journal_posts (id, title, slug, excerpt, body, cover_url, tags, is_published, published_at)
VALUES
  (
    '44444444-0000-0000-0000-000000000001',
    'The 72-Hour Croissant: Why Patience Makes the Difference',
    'the-72-hour-croissant',
    'Most bakeries give their laminated dough 24 hours. We give it 72. Here''s what that extra time actually does.',
    '## Why three days?

It starts with the détrempe — the initial dough. We mix it cold, just until the flour hydrates, then it rests in the fridge overnight. The next morning, we lock in the butter block: 84% fat AOP Charentes-Poitou, beurrage at exactly 14°C so it bends without cracking.

## The lamination

Three turns of folding and chilling. Each turn doubles the layers. After three turns from a single butter block you have 729 layers. We stop there — go further and the layers merge, the steam can''t separate them, and you lose the honeycomb pull.

## Why it matters

The three-day process creates over 700 distinct layers. The result is a croissant that shatters when you bite it and pulls apart in long, honeycomb ribbons. It doesn''t taste like bread pretending to be a croissant. It tastes like a croissant.',
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1400&q=80&ixid=gc-26',
    ARRAY['baking', 'technique', 'pastry'],
    TRUE,
    NOW() - INTERVAL '14 days'
  ),
  (
    '44444444-0000-0000-0000-000000000002',
    'Single-Origin: Our New Ethiopia Yirgacheffe',
    'ethiopia-yirgacheffe',
    'We just switched our espresso blend to a washed Ethiopian lot from the Gedeo Zone. We''re a little obsessed.',
    '## The farm

The farm sits at 1,900 metres in the Gedeo Zone of southern Ethiopia — the heartland of Yirgacheffe coffee. The cherries are hand-sorted and washed in raised beds under partial shade, which preserves the delicate florals that make this origin so recognisable.

## What it tastes like

As a flat white it''s bright and clean with bergamot and jasmine top notes. As a filter it opens up into something almost tea-like — light body, floral, clean finish.

## How long we have it

We''re running it until the lot runs out — probably six weeks. When it''s gone we''ll move to a Kenyan Kiambu, which is heading in a different direction: blackcurrant, tomato, brown sugar.',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1400&q=80&ixid=gc-27',
    ARRAY['coffee', 'origins', 'seasonal'],
    TRUE,
    NOW() - INTERVAL '7 days'
  ),
  (
    '44444444-0000-0000-0000-000000000003',
    'How We Plan a Day''s Bake',
    'how-we-plan-a-days-bake',
    'Every evening, our head baker maps out the next morning: what goes in the oven at 05:00 and why.',
    '## The 10pm meeting

By 10pm the doughs are shaped and chilling. The forecast for tomorrow says cold — that means slower fermentation. We adjust the preferment percentage up by 2%. Our head baker cross-checks last Tuesday''s sales data: croissants sold out by 10am, focaccia had three left at close.

## What gets changed

Tomorrow''s bake will be 48 croissants (up from 40), one fewer focaccia, and an extra sourdough loaf. The cardamom buns had a good week, so we''re keeping them on.

## The goal

Zero waste and zero disappointment. We never quite achieve it. But the process of trying is what keeps the bread honest.',
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1400&q=80&ixid=gc-28',
    ARRAY['behind-the-scenes', 'baking', 'process'],
    TRUE,
    NOW() - INTERVAL '2 days'
  ),
  (
    '44444444-0000-0000-0000-000000000004',
    'The Sourdough Starter: A Kitchen Pet Since 2015',
    'sourdough-starter',
    'Our starter has been alive since we opened. It has a name. It''s been on holiday with us. Here''s how we keep it going.',
    '## Meet Gerald

Gerald was born in October 2015 when our founder mixed equal weights of organic rye flour and filtered water in a Kilner jar and left it on a warm shelf. The wild yeasts from the flour and the ambient air colonised it over five days. Gerald is now nine years old.

## Keeping him healthy

Gerald gets fed every morning at 05:30 — 50g of organic wholemeal flour, 50g of filtered water. He peaks at around 09:00: doubled in size, domed, full of bubbles. That''s when we pull 200g for the day''s levain.

## What he does for the bread

A healthy starter produces lactic and acetic acids during fermentation. The balance between them determines the flavour profile: lactic acid gives yoghurt notes, acetic gives vinegar. Cold and stiff = more acetic (sharper). Warm and wet = more lactic (milder).',
    'https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=1400&q=80&ixid=gc-29',
    ARRAY['baking', 'sourdough', 'technique'],
    TRUE,
    NOW() - INTERVAL '21 days'
  ),
  (
    '44444444-0000-0000-0000-000000000005',
    'On Cake: Why We Won''t Do a Supermarket Finish',
    'on-cake-why-no-supermarket-finish',
    'Smooth fondant, uniform piped rosettes, edible printing. We do none of it. Here''s our philosophy on celebration cakes.',
    '## The texture question

Fondant locks moisture in, which sounds good, but it also seals the cake away from you. You peel it off before you eat. That''s not a celebration cake — it''s a cake in a plastic wrapper.

## What we do instead

Textured buttercream: palette-knife strokes, imperfect ruffles, natural edges. The cake should look handmade because it is handmade. If it''s going to be photographed (and it usually is), we want it to look like food.

## The brief

We ask every customer three questions: who is it for, what do they love, and what''s the occasion. The design follows from the answers. We''ve made cakes that look like books, record players, and once, a very detailed replica of a Labrador.',
    'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=1400&q=80&ixid=gc-30',
    ARRAY['cakes', 'philosophy', 'design'],
    TRUE,
    NOW() - INTERVAL '30 days'
  ),
  (
    '44444444-0000-0000-0000-000000000006',
    'Five Things We''ve Learned From Running Three Bakeries',
    'five-things-three-bakeries',
    'Opening a second location felt manageable. Opening a third taught us everything we didn''t know the first time.',
    '## 1. Culture doesn''t scale automatically

What works in one kitchen doesn''t automatically transfer to the next. You have to teach it deliberately. We spent three months shadowing at Shoreditch before the opening.

## 2. Proximity matters more than systems

A WhatsApp group is not a management structure. When something goes wrong at Notting Hill, someone senior needs to be there, not on a call.

## 3. The menu has to fit the neighbourhood

Marylebone customers buy celebration cakes. Shoreditch customers want to-go boxes. Notting Hill customers sit for two hours on a Saturday. Same menu, different volumes, different emphasis.

## 4. Consistency is the product

The croissant at Shoreditch should taste identical to the one at Marylebone. We test this monthly. We''ve failed this test three times. Each failure led to a process change.

## 5. Rest is part of the product

Burnt-out bakers make worse bread. We close on Sundays. We always will.',
    'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?w=1400&q=80&ixid=gc-31',
    ARRAY['business', 'behind-the-scenes', 'team'],
    TRUE,
    NOW() - INTERVAL '45 days'
  )
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Reviews (8) — requires real user IDs; using placeholder auth UUIDs.
-- In production these are created by authenticated users.
-- For local dev, temporarily disable the FK or insert test users first.
-- ────────────────────────────────────────────────────────────
-- (omitted to avoid FK violations on fresh project — add via dashboard)

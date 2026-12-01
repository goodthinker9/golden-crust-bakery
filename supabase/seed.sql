-- ============================================================
-- Golden Crust Bakery — Seed Data
-- ============================================================
-- Run AFTER migrations. Idempotent via ON CONFLICT DO NOTHING.

-- ────────────────────────────────────────────────────────────
-- Branches
-- ────────────────────────────────────────────────────────────
INSERT INTO public.branches (id, name, slug, address, phone, opens_at, closes_at, features, is_active)
VALUES
  (
    '11111111-0000-0000-0000-000000000001',
    'Golden Crust – Marylebone',
    'marylebone',
    '42 Chiltern Street, Marylebone, London W1U 7QJ',
    '+44 20 7123 4567',
    '07:00', '18:00',
    ARRAY['dine-in', 'takeaway', 'custom-cakes', 'wifi'],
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
-- Products (~20)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.products
  (id, category_id, name, slug, description, price, allergens, tags, is_vegan, is_active)
VALUES
  -- Bread
  ('33333333-0000-0000-0000-000000000001',
   '22222222-0000-0000-0000-000000000001',
   'Country Sourdough', 'country-sourdough',
   'Our signature 24-hour cold-fermented country sourdough. Crackly crust, open crumb.',
   6.50, ARRAY['gluten'], ARRAY['signature','bestseller'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000002',
   '22222222-0000-0000-0000-000000000001',
   'Seeded Rye Loaf', 'seeded-rye',
   'Dense, nutty rye bread packed with sunflower, pumpkin and poppy seeds.',
   5.80, ARRAY['gluten'], ARRAY['healthy'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000003',
   '22222222-0000-0000-0000-000000000001',
   'Focaccia al Rosmarino', 'focaccia-rosmarino',
   'Pillowy focaccia drizzled with Sicilian olive oil and fresh rosemary.',
   4.20, ARRAY['gluten'], ARRAY['vegan','seasonal'], TRUE, TRUE),

  -- Pastries
  ('33333333-0000-0000-0000-000000000004',
   '22222222-0000-0000-0000-000000000002',
   'Butter Croissant', 'butter-croissant',
   'Classic French croissant made with 84 % AOP butter. 72-hour lamination.',
   3.20, ARRAY['gluten','dairy','eggs'], ARRAY['bestseller','morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000005',
   '22222222-0000-0000-0000-000000000002',
   'Pain au Chocolat', 'pain-au-chocolat',
   'Two Valrhona dark chocolate batons wrapped in our signature croissant dough.',
   3.80, ARRAY['gluten','dairy','eggs','soya'], ARRAY['morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000006',
   '22222222-0000-0000-0000-000000000002',
   'Almond Croissant', 'almond-croissant',
   'Day-old croissant rebaked with frangipane and flaked almonds.',
   4.00, ARRAY['gluten','dairy','eggs','nuts'], ARRAY['morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000007',
   '22222222-0000-0000-0000-000000000002',
   'Cardamom Morning Bun', 'cardamom-morning-bun',
   'Swirled bun with cardamom sugar and orange zest, finished with pearl sugar.',
   3.50, ARRAY['gluten','dairy','eggs'], ARRAY['seasonal','morning'], FALSE, TRUE),

  -- Cakes
  ('33333333-0000-0000-0000-000000000008',
   '22222222-0000-0000-0000-000000000003',
   'Victoria Sponge Celebration Cake', 'victoria-sponge-celebration',
   'Light vanilla sponge with strawberry jam and chantilly cream. Serves 8–12.',
   52.00, ARRAY['gluten','dairy','eggs'], ARRAY['celebration','bestseller'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000009',
   '22222222-0000-0000-0000-000000000003',
   'Salted Caramel Drip Cake', 'salted-caramel-drip',
   'Four-layer caramel sponge with salted caramel buttercream and a glossy drip.',
   68.00, ARRAY['gluten','dairy','eggs'], ARRAY['celebration','premium'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000010',
   '22222222-0000-0000-0000-000000000003',
   'Vegan Chocolate Fudge Cake', 'vegan-chocolate-fudge',
   'Three-layer dark chocolate cake with ganache frosting. 100% plant-based.',
   58.00, ARRAY['gluten','soya'], ARRAY['vegan','celebration'], TRUE, TRUE),

  -- Coffee
  ('33333333-0000-0000-0000-000000000011',
   '22222222-0000-0000-0000-000000000004',
   'Flat White', 'flat-white',
   'Double ristretto with steamed whole milk. Single-origin Ethiopia Yirgacheffe.',
   3.50, ARRAY['dairy'], ARRAY['coffee','morning'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000012',
   '22222222-0000-0000-0000-000000000004',
   'Oat Latte', 'oat-latte',
   'Smooth espresso with Oatly barista oat milk. Available iced.',
   4.00, ARRAY['oats'], ARRAY['coffee','vegan'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000013',
   '22222222-0000-0000-0000-000000000004',
   'Seasonal Filter Coffee', 'filter-coffee',
   'Hand-brewed V60 filter using our rotating single-origin roast.',
   3.00, ARRAY[]::TEXT[], ARRAY['coffee','vegan'], TRUE, TRUE),

  -- Savoury
  ('33333333-0000-0000-0000-000000000014',
   '22222222-0000-0000-0000-000000000005',
   'Ham & Comté Croissant', 'ham-comte-croissant',
   'Toasted croissant filled with slow-cooked ham and melted Comté.',
   6.80, ARRAY['gluten','dairy','eggs'], ARRAY['lunch','savoury'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000015',
   '22222222-0000-0000-0000-000000000005',
   'Spinach & Feta Quiche', 'spinach-feta-quiche',
   'Buttery shortcrust tart with wilted spinach, feta and a silky egg custard.',
   5.50, ARRAY['gluten','dairy','eggs'], ARRAY['lunch','vegetarian'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000016',
   '22222222-0000-0000-0000-000000000005',
   'Roasted Veg & Hummus Tartine', 'veg-hummus-tartine',
   'Open sourdough with whipped hummus, roasted veg and za'atar. Vegan.',
   7.20, ARRAY['gluten','sesame'], ARRAY['lunch','vegan'], TRUE, TRUE),

  -- Treats
  ('33333333-0000-0000-0000-000000000017',
   '22222222-0000-0000-0000-000000000006',
   'Brown Butter Chocolate Chip Cookie', 'choc-chip-cookie',
   'Giant cookie baked fresh every two hours. Crispy edges, gooey centre.',
   2.80, ARRAY['gluten','dairy','eggs'], ARRAY['bestseller','snack'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000018',
   '22222222-0000-0000-0000-000000000006',
   'Tahini Blondie', 'tahini-blondie',
   'Dense, fudgy blondie swirled with tahini and finished with fleur de sel.',
   3.20, ARRAY['gluten','dairy','eggs','sesame'], ARRAY['snack'], FALSE, TRUE),

  ('33333333-0000-0000-0000-000000000019',
   '22222222-0000-0000-0000-000000000006',
   'Vegan Peanut Butter Brownie', 'pb-brownie',
   'Fudgy dark chocolate brownie swirled with peanut butter. Dairy-free.',
   3.20, ARRAY['gluten','peanuts','soya'], ARRAY['vegan','snack'], TRUE, TRUE),

  ('33333333-0000-0000-0000-000000000020',
   '22222222-0000-0000-0000-000000000006',
   'Shortbread Fingers', 'shortbread-fingers',
   'Traditional Scottish shortbread: three ingredients, perfect every time.',
   2.00, ARRAY['gluten','dairy'], ARRAY['snack'], FALSE, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Cake options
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
  )
ON CONFLICT (product_id) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Sample inventory (today's date)
-- ────────────────────────────────────────────────────────────
INSERT INTO public.branch_inventory (branch_id, product_id, date, qty_baked, qty_left, ready_at)
VALUES
  -- Marylebone
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000001', CURRENT_DATE, 12, 8,  NOW() - INTERVAL '2 hours'),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000004', CURRENT_DATE, 40, 24, NOW() - INTERVAL '3 hours'),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000005', CURRENT_DATE, 30, 18, NOW() - INTERVAL '3 hours'),
  ('11111111-0000-0000-0000-000000000001','33333333-0000-0000-0000-000000000011', CURRENT_DATE, 50, 50, NOW()),
  -- Shoreditch
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000004', CURRENT_DATE, 35, 20, NOW() - INTERVAL '2 hours'),
  ('11111111-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000017', CURRENT_DATE, 60, 44, NOW() - INTERVAL '1 hour'),
  -- Notting Hill
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000003', CURRENT_DATE, 10, 7,  NOW() - INTERVAL '1 hour'),
  ('11111111-0000-0000-0000-000000000003','33333333-0000-0000-0000-000000000007', CURRENT_DATE, 20, 15, NOW() - INTERVAL '2 hours')
ON CONFLICT (branch_id, product_id, date) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Journal posts
-- ────────────────────────────────────────────────────────────
INSERT INTO public.journal_posts (id, title, slug, excerpt, body, tags, is_published, published_at)
VALUES
  (
    '44444444-0000-0000-0000-000000000001',
    'The 72-Hour Croissant: Why Patience Makes the Difference',
    'the-72-hour-croissant',
    'Most bakeries give their laminated dough 24 hours. We give it 72. Here''s what that extra time actually does.',
    '<p>It starts with the détrempe — the initial dough. We mix it cold, just until the flour hydrates, then it rests in the fridge overnight. The next morning, we lock in the butter block: 84 % fat AOP Charentes-Poitou, beurrage at exactly 14 °C so it bends without cracking...</p><p>The three-day process creates over 700 layers. The result is a croissant that shatters when you bite it and pulls apart in long, honeycomb ribbons. It doesn''t taste like bread pretending to be a croissant. It tastes like a croissant.</p>',
    ARRAY['baking', 'technique', 'pastry'],
    TRUE,
    NOW() - INTERVAL '14 days'
  ),
  (
    '44444444-0000-0000-0000-000000000002',
    'Single-Origin: Our New Ethiopia Yirgacheffe',
    'ethiopia-yirgacheffe',
    'We just switched our espresso blend to a washed Ethiopian lot from the Gedeo Zone. We''re a little obsessed.',
    '<p>The farm sits at 1,900 metres in the Gedeo Zone of southern Ethiopia — the heartland of Yirgacheffe coffee. The cherries are hand-sorted and washed in raised beds under partial shade, which preserves the delicate florals that make this origin so recognisable...</p><p>As a flat white it''s bright and clean with bergamot and jasmine top notes. As a filter it opens up into something almost tea-like. We''re running it until the lot runs out — probably six weeks.</p>',
    ARRAY['coffee', 'origins', 'seasonal'],
    TRUE,
    NOW() - INTERVAL '7 days'
  ),
  (
    '44444444-0000-0000-0000-000000000003',
    'How We Plan a Day''s Bake',
    'how-we-plan-a-days-bake',
    'Every evening, our head baker maps out the next morning: what goes in the oven at 05:00 and why.',
    '<p>By 10 pm the doughs are shaped and chilling. The forecast for tomorrow says cold, which means slower fermentation — we adjust the preferment percentage up by 2 %. Our head baker cross-checks last Tuesday''s sales data: croissants sold out by 10 am, focaccia had three left at close...</p><p>The goal is zero waste and zero disappointment. We never quite achieve it. But the process of trying is what keeps the bread honest.</p>',
    ARRAY['behind-the-scenes', 'baking', 'process'],
    TRUE,
    NOW() - INTERVAL '2 days'
  )
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────
-- Sample reviews (no auth.users rows in seed — placeholders)
-- These will only insert if the referenced user IDs exist.
-- Use the admin panel to add reviews after creating test users.
-- ────────────────────────────────────────────────────────────
-- (omitted intentionally to avoid FK violations in a fresh project)

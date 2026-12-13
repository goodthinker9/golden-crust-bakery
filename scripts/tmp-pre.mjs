import { chromium } from 'playwright';
const P = (id, name, slug, price, cat) => ({ id, name, slug, price, description: '', image_url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400', allergens: [], tags: [], is_vegan: false, is_active: true, created_at: '', updated_at: '', category_id: cat });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.route('**/api/products*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [
  P('p1', 'Butter croissant', 'butter-croissant', 3.2, 'pastries'),
  P('p2', 'Cardamom bun', 'cardamom-morning-bun', 3.5, 'pastries'),
  P('p3', 'Country sourdough', 'country-sourdough', 6.5, 'pastries'),
  P('p4', 'Strawberry layer cake', 'victoria-sponge-celebration', 6.8, 'pastries'),
  P('p5', 'Sea salt cookie', 'choc-chip-cookie', 2.8, 'pastries'),
  P('p6', 'Berry tart', 'lemon-elderflower', 5.5, 'pastries'),
] }) }));
await page.route('**/api/branches*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: [
  { id: 'b1', name: 'Golden Crust – Marylebone', slug: 'marylebone' },
  { id: 'b2', name: 'Golden Crust – Shoreditch', slug: 'shoreditch' },
] }) }));
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
await page.locator('.preorder-section').scrollIntoViewIfNeeded();
await page.waitForTimeout(1500);
await page.locator('.preorder-item').nth(0).click();
await page.locator('.preorder-item').nth(2).click();
await page.waitForTimeout(800);
await page.locator('.preorder-section').screenshot({ path: 'C:/Users/kalid/AppData/Local/Temp/pre.jpg', type: 'jpeg', quality: 80 });
console.log(JSON.stringify(await page.evaluate(() => ({
  imgs: [...document.querySelectorAll('.preorder-item__image img')].map((i) => i.getAttribute('src')),
  box: [...document.querySelectorAll('.preorder-box__list img')].map((i) => i.getAttribute('src')),
}))));
await browser.close();

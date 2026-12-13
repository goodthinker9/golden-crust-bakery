import { chromium } from 'playwright';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('PAGEERR', String(e).slice(0, 400)));
page.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url().slice(0, 120)); });
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
console.log('sections', await page.evaluate(() => [...document.querySelectorAll('section')].map((s) => s.className).join(' | ')));
await browser.close();

// Monetisation + legal tour (mobile, no-key state).
// Usage: node scripts/monetisation-shots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/monetisation-shots';
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const w = (ms) => page.waitForTimeout(ms);
const btn = (name) => page.getByRole('button', { name }).first();
const dismiss = async () => {
  for (let i = 0; i < 6; i++) {
    const c = page.locator('.event-card .event-choice').first();
    if (!(await c.isVisible().catch(() => false))) break;
    await c.click(); await w(250);
  }
};

// title + legal summary
await page.goto(BASE + '/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload(); await w(1200);
await btn(/^Privacy$/).click(); await w(500);
await shot('01-title-privacy');
await btn(/^Privacy$/).click(); await w(300);

// create a character
await btn(/Move to Peckwell|Move in/).click().catch(async () => { await page.locator('.title-buttons .btn-primary').click(); });
await w(500);
await page.getByLabel('Character name').fill('Dee');
await page.locator('button.btn-primary').last().click();
await w(2000); await dismiss();
await page.evaluate(() => { window.__ukl.events.off = true; });
await btn('Skip').click().catch(() => {}); await w(500); await dismiss();

// billboard enquiry -> reserve (no-key)
await page.evaluate(() => window.__ukl.setDialog({ kind: 'billboard', bb: window.__ukl.engine.city.billboards[0] }));
await w(700);
await shot('02-billboard-enquiry');
await page.getByLabel(/Business name/).fill('Crumbs Test Bakery');
await page.getByLabel(/Contact email/).fill('ads@example.co.uk');
await page.getByLabel(/Headline/).fill('HOT ROLLS THIS WAY');
await btn(/Reserve this slot/).click(); await w(700);
console.log('billboard reserve text:', (await page.locator('.billboard-modal').textContent()).includes('nothing has been charged'));
await shot('03-billboard-reserved-nokey');
await page.getByRole('button', { name: 'Close' }).click(); await w(400);

// bank top-ups -> reserve (no-key)
await page.evaluate(() => window.__ukl.setPhone('bank'));
await w(700);
await page.locator('.phone-screen').evaluate((el) => { el.scrollTop = el.scrollHeight; });
await w(400);
await shot('04-bank-topups');
await btn(/Reserve Payday energy/).click(); await w(600);
await page.locator('.phone-screen').evaluate((el) => { el.scrollTop = el.scrollHeight; });
await w(400);
console.log('topup reserve text:', (await page.locator('.phone-screen').textContent()).includes('nothing has been charged'));
await shot('05-topup-reserved-nokey');

// settings legal
await page.evaluate(() => window.__ukl.setPhone('settings'));
await w(700);
await btn(/^Terms$/).click(); await w(500);
await shot('06-settings-terms');

// static pages + checkout return
await page.goto(BASE + '/privacy.html'); await w(600);
await shot('07-privacy-page');
await page.goto(BASE + '/?checkout=success'); await w(1200);
console.log('pending verification shown:', (await page.locator('body').textContent()).includes('pending verification'));
await shot('08-checkout-return-pending');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
if (errors.length) process.exit(1);

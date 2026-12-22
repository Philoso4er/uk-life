// World map + Manchester expansion screenshot tour.
// Usage: node scripts/worldmap-shots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/worldmap-shots';
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 420, height: 860 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const w = (ms) => page.waitForTimeout(ms);
const dbg = (fn, arg) => page.evaluate(fn, arg);
const btn = (name) => page.getByRole('button', { name }).first();
const dismiss = async () => {
  for (let i = 0; i < 6; i++) {
    const c = page.locator('.event-card .event-choice').first();
    if (!(await c.isVisible().catch(() => false))) break;
    await c.click(); await w(250);
  }
};

await page.goto(BASE + '/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload(); await w(1200);
await page.getByLabel('Choose your city').selectOption('manchester'); await w(400);
await btn(/Move to Manchester/).click(); await w(400);
await page.getByLabel('Character name').fill('Dee');
await btn(/Move to Manchester →/).click(); await w(1800);
await dismiss();
await dbg(() => { window.__ukl.events.off = true; });
await dbg(() => {
  const u = window.__ukl;
  const t = u.london(Date.now() + u.getClockOffset());
  const cur = t.dayIdx * 1440 + t.hh * 60 + t.mm;
  let delta = 1 * 1440 + 12 * 60 + 30 - cur;
  if (delta <= 0) delta += 7 * 1440;
  u.setClockOffset(u.getClockOffset() + delta * 60000);
});
await w(900); await dismiss();
await btn('Skip').click().catch(() => {}); await w(400);

// UK map from the bottom-bar button
await page.getByTestId('world-map-btn').click(); await w(700);
await shot('world-01-uk-map');
// select Peckwell: detail + minimap + travel button
await page.locator('.world-node', { hasText: 'Peckwell' }).click(); await w(500);
await page.locator('.world-detail').scrollIntoViewIfNeeded(); await w(400);
await shot('world-02-peckwell-detail');
// coming soon: London
await page.locator('.world-list .item').filter({ has: page.locator('.item-name', { hasText: /^London$/ }) }).getByRole('button').click(); await w(500);
await page.locator('.world-detail').scrollIntoViewIfNeeded(); await w(400);
await shot('world-03-london-coming-soon');
await page.keyboard.press('Escape'); await w(500);

// new district on foot
const go = async (x, y, name) => {
  await dbg(([x, y]) => { const e = window.__ukl.engine; e.teleport(x, y); e.touch(); }, [x, y]);
  await w(1100); await shot(name);
};
await go(20.5, 49.45, 'world-04-didsbury-high-street');
await go(37.5, 49.45, 'world-05-didsbury-arms');
await go(46.5, 58.4, 'world-06-fletcher-moss');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();

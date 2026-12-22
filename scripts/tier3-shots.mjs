// Tier 3 screenshot tour: Empire app, showcase, 10-job board, buy-home list.
// Usage: node scripts/tier3-shots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/tier3-shots';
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
await btn(/Move to Peckwell|Carry on|New character/).click().catch(() => {});
await w(500);
const nameInput = page.getByLabel('Character name');
if (await nameInput.isVisible().catch(() => false)) {
  await nameInput.fill('Dee');
  await w(300);
  await btn(/Move to Peckwell →|Start|Move in/).click().catch(() => {});
}
await w(1800);
await dismiss();
await dbg(() => { window.__ukl.events.off = true; });
await btn('Skip').click().catch(() => {});
await w(400);

// Seed a Tier 3 life: rich, homeowner with mortgage, two businesses, furnished
await dbg(() => {
  const u = window.__ukl;
  const s = u.engine.save;
  s.money = 18500;
  s.shifts = 12;
  s.job = 'nurse';
  s.jobLevel = 3;
  s.home = 'studio';
  s.ownsHome = true;
  s.rent = 0;
  s.mortgageBalance = 8420;
  s.mortgageWeekly = 283;
  s.tier3 = {
    businesses: [
      { id: 'bizcafe1', type: 'cafe', city: 'peckwell', name: 'Flat White Lies', priceTier: 1, staff: 2, reputation: 68, opened: '2026-12-01', lastNet: 214, weeks: 3 },
      { id: 'bizstall1', type: 'stall', city: 'peckwell', name: 'Two For A Fiver', priceTier: 0, staff: 1, reputation: 74, opened: '2026-12-08', lastNet: 96, weeks: 2 },
    ],
    showcase: { open: true, furniture: ['plant', 'rug2', 'books', 'art', 'sofa2', 'console'], visits: 23, likes: 41 },
  };
  u.writeSave(s);
  u.engine.touch();
});
await w(600);

await dbg(() => window.__ukl.setPhone('empire'));
await w(900); await shot('tier3-01-empire');
await dbg(() => window.__ukl.setPhone('stuff'));
await w(900); await shot('tier3-02-showcase');
await dbg(() => window.__ukl.setPhone(null));
await w(400);

// Jobs board: ten careers
await dbg(() => {
  const u = window.__ukl;
  u.setDialog({ kind: 'building', b: u.building('jobcentre') });
});
await w(700);
await page.locator('button', { hasText: 'Jobs (kiosk)' }).first().click();
await w(700); await shot('tier3-03-jobs');
await page.evaluate(() => window.scrollTo(0, 0));

// Homes list with buy/mortgage options
await dbg(() => {
  const u = window.__ukl;
  const lettings = u.engine.city.buildings.find((b) => b.kind === 'lettings');
  u.setDialog({ kind: 'building', b: lettings });
});
await w(700);
await page.locator('button', { hasText: /^Homes$/ }).first().click();
await w(700); await shot('tier3-04-buy-home');

// Home interior with showcase furniture
await dbg(() => {
  const u = window.__ukl;
  u.setDialog(null);
  const home = u.engine.city.buildings.find((b) => b.homeId === 'studio');
  const f = { x: home.x + home.door + 0.5, y: home.y + home.h + 0.55 };
  u.engine.teleport(f.x, f.y);
  u.engine.touch();
});
await w(800);
await btn(/(?:Enter|Go in)/).click().catch(() => {});
await w(1200);
await shot('tier3-05-home-interior');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();

// Expansion + Natter-delete + title-picker tour (mobile).
// Usage: node scripts/expansion-shots.mjs [baseUrl] [outDir]
// Walks spawn -> far corner of both appended districts (Linthorpe Village &
// Acklam-ish in Middlesbrough, Peckwell Rye-ish in Peckwell), posts and
// deletes a Natter post, and checks the title city picker fits small screens.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/expansion-shots';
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
const dbg = (fn, arg) => page.evaluate(fn, arg);
const btn = (name) => page.getByRole('button', { name }).first();
const dismiss = async () => {
  for (let i = 0; i < 6; i++) {
    const c = page.locator('.event-card .event-choice').first();
    if (!(await c.isVisible().catch(() => false))) break;
    await c.click(); await w(250);
  }
};
const daylight = () => dbg(() => {
  const u = window.__ukl;
  const t = u.london(Date.now() + u.getClockOffset());
  const cur = t.dayIdx * 1440 + t.hh * 60 + t.mm;
  let delta = 1 * 1440 + 12 * 60 + 30 - cur;
  if (delta <= 0) delta += 7 * 1440;
  u.setClockOffset(u.getClockOffset() + delta * 60000);
});
/** Walk (real pathfinding, sped up) to a tile and wait to arrive. */
const walk = async (x, y, name) => {
  const go = () => dbg(([x, y]) => { const e = window.__ukl.engine; e.player.spd = 10; e.walkTo(x, y); }, [x, y]);
  await go();
  const t0 = Date.now();
  let last = null, stillSince = Date.now();
  for (;;) {
    const p = await dbg(() => window.__ukl.engine.playerPos);
    if (Math.hypot(p.x - x, p.y - y) < 1.2) break;
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.3) { last = p; stillSince = Date.now(); }
    else if (Date.now() - stillSince > 8000) { await dismiss(); await go(); stillSince = Date.now(); } // card up / traffic wait: nudge
    if (Date.now() - t0 > 120000) throw new Error(`walk to ${x},${y} timed out at ${JSON.stringify(p)}`);
    await w(400);
  }
  await w(700);
  if (name) await shot(name);
  console.log(`walked to ${x},${y}`, await dbg(() => window.__ukl.engine.playerPos));
};

// ---- title: no save, Peckwell default, dropdown picker
await page.goto(BASE + '/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload(); await w(1200);
console.log('title select default:', await page.getByLabel('Choose your city').inputValue());
await shot('01-title-mobile-picker');

// ---- create in Middlesbrough via the dropdown
await page.getByLabel('Choose your city').selectOption('middlesbrough'); await w(400);
await btn(/Move to Middlesbrough/).click(); await w(400);
await page.getByLabel('Character name').fill('Dee');
await btn(/Move to Middlesbrough →/).click(); await w(1800);
await dismiss();
await dbg(() => { window.__ukl.events.off = true; });
await daylight(); await w(900); await dismiss();
await btn('Skip').click().catch(() => {}); await w(400);
await shot('02-boro-spawn');

// ---- walk Boro spawn -> Albert Park gates -> Linthorpe Village -> far corner
await walk(31, 44, '03-boro-albert-park');
await walk(31, 49.5, '04-boro-linthorpe-gates');
await walk(12, 49.5, '05-boro-linthorpe-high-street');
await walk(62, 58.5, '06-boro-acklam-far-corner');

// ---- Natter: post with spaces, then delete it via the ⋯ menu
await dbg(() => window.__ukl.setPhone('natter')); await w(700);
const ta = page.getByLabel('New post');
await ta.click(); await w(200);
await page.keyboard.type('Linthorpe is online.', { delay: 30 });
console.log('composer value:', JSON.stringify(await ta.inputValue()));
await btn(/^Post$/).click(); await w(700);
const firstPost = page.locator('.post').first();
console.log('feed first post:', JSON.stringify(await firstPost.locator('.post-text').textContent()));
await shot('07-natter-posted');
await firstPost.getByRole('button', { name: 'More' }).click(); await w(400);
await shot('08-natter-own-menu');
await btn(/Delete post/).click(); await w(400);
await shot('09-natter-delete-confirm');
await btn(/Tap again to delete/).click(); await w(700);
console.log('post still in feed:', await page.locator('.post-text', { hasText: 'Linthorpe is online.' }).count());
await shot('10-natter-deleted');
await dbg(() => window.__ukl.setPhone(null)); await w(400);

// ---- reload: title with a Boro save, Peckwell default, travel spelled out
await page.reload(); await w(1400);
console.log('title select with Boro save:', await page.getByLabel('Choose your city').inputValue());
await shot('11-title-travel-to-peckwell');
await btn(/Travel to Peckwell as Dee/).click(); await w(2000);
await dismiss();
await dbg(() => { window.__ukl.events.off = true; });
await daylight(); await w(900); await dismiss();
await btn('Skip').click().catch(() => {}); await w(400);
console.log('city after travel:', await dbg(() => window.__ukl.engine.city.id));
await shot('12-peckwell-spawn');

// ---- walk Peckwell spawn -> Common -> Rye high street -> far corner
await walk(33, 36, '13-peckwell-common');
await walk(28.5, 47.5, '14-peckwell-rye-gates');
await walk(12, 47.5, '15-peckwell-rye-high-street');
await walk(58.5, 56.5, '16-peckwell-rye-far-corner');

// ---- title fits short viewports
await page.setViewportSize({ width: 390, height: 640 });
await page.reload(); await w(1400);
await shot('17-title-390x640');
console.log('card box 390x640:', await page.locator('.title-card').evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, scrollH: el.scrollHeight, clientH: el.clientHeight }; }));
await page.setViewportSize({ width: 360, height: 560 });
await w(600);
await shot('18-title-360x560');
console.log('card box 360x560:', await page.locator('.title-card').evaluate((el) => { const r = el.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, scrollH: el.scrollHeight, clientH: el.clientHeight }; }));

console.log('errors:', errors.length ? errors : 'none');
await browser.close();
if (errors.length) process.exit(1);

// Manchester screenshot tour. Usage: node scripts/manc-shots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/manc-shots';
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
const go = async (x, y, name) => {
  await dbg(([x, y]) => { const e = window.__ukl.engine; e.teleport(x, y); e.touch(); }, [x, y]);
  await w(1100); await shot(name);
};
const enter = async (x, y, re, name) => {
  await dbg(([x, y]) => { const e = window.__ukl.engine; e.teleport(x, y); e.touch(); }, [x, y]);
  await w(500);
  await btn(re).click(); await w(1000);
  await dbg(() => { const u = window.__ukl; if (u.engine.inside && u.engine.scene) u.setDialog({ kind: 'building', b: u.engine.inside }); });
  await w(500); await shot(name);
  await page.keyboard.press('Escape').catch(() => {});
  await dbg(() => { const e = window.__ukl.engine; if (e.inside) e.leaveInterior?.(); });
  await w(600);
};

await page.goto(BASE + '/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload(); await w(1200);
await page.getByLabel('Choose your city').selectOption('manchester'); await w(500);
await shot('manc-01-title');
await btn(/Move to Manchester/).click(); await w(400);
await page.getByLabel('Character name').fill('Dee');
await w(400); await shot('manc-02-create');
await btn(/Move to Manchester →/).click(); await w(1800);
await dismiss();
await dbg(() => { window.__ukl.events.off = true; });
// Tuesday lunchtime for open shops / daylight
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

await go(38.5, 10.55, 'manc-03-piccadilly-spawn');
await go(26.5, 19.6, 'manc-04-piccadilly-gardens');
await go(46.5, 13.4, 'manc-05-northern-quarter');
await go(28.5, 23.5, 'manc-06-market-street');
await go(13.5, 26.4, 'manc-07-canal-street');
await go(14.5, 29.45, 'manc-08-oxford-road-uni');
await go(8.5, 10.4, 'manc-09-albert-square');
await go(37.5, 41.55, 'manc-10-curry-mile');
await go(11.5, 44.6, 'manc-11-canal-ducks');
await go(4, 4.5, 'manc-12-tower-view');
await enter(37.5, 41.55, /(?:Enter|Go in).*Curry Mile/, 'manc-13-kebab-interior');
await enter(20.5, 26.55, /(?:Enter|Go in).*Gig Institute/, 'manc-14-gig-interior');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();

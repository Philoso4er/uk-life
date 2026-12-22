// Middlesbrough screenshot tour. Usage: node scripts/boro-shots.mjs [baseUrl] [outDir]
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4173';
const OUT = process.argv[3] || '../proactivity/boro-shots';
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
await page.getByLabel('Choose your city').selectOption('middlesbrough'); await w(500);
await shot('boro-01-title');
await btn(/Move to Middlesbrough/).click(); await w(400);
await page.getByLabel('Character name').fill('Dee');
await w(400); await shot('boro-02-create');
await btn(/Move to Middlesbrough →/).click(); await w(1800);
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

await go(6.5, 10.55, 'boro-03-station-spawn');
await go(25.5, 19.6, 'boro-04-captain-cook-square');
await go(31, 24, 'boro-05-linthorpe-road');
await go(5.5, 26.55, 'boro-06-parmo-palace');
await go(14.5, 29.45, 'boro-07-campus-su');
await go(16, 35.7, 'boro-08-southfield');
await go(44, 45.4, 'boro-09-albert-park');
await go(52, 4.5, 'boro-10-transporter-view');
await enter(5.5, 26.55, /(?:Enter|Go in).*Parmo Palace/, 'boro-11-parmo-interior');
await enter(6.5, 29.45, /(?:Enter|Go in).*Tees Uni Library/, 'boro-12-uni-interior');

console.log('errors:', errors.length ? errors : 'none');
await browser.close();

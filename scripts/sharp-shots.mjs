// Before/after mobile screenshots for the 2D sharpness pass.
// Usage: node /tmp/sharp-shots.mjs <outDir>
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const w = (ms) => page.waitForTimeout(ms);
const shot = (n) => page.screenshot({ path: `${OUT}/${n}.png` });
const dbg = (fn, arg) => page.evaluate(fn, arg);
const btn = (name) => page.getByRole('button', { name }).first();

await page.goto('http://localhost:4173/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload();
await w(1200);
await btn(/Move to Peckwell/).click();
await w(300);
await page.getByLabel('Character name').fill('Priya');
await btn('Afro').click(); await btn('Puffer').click(); await btn('Cans').click();
await btn(/Move to Peckwell →/).click();
await w(1600);
for (let i = 0; i < 6; i++) {
  const c = page.locator('.event-card .event-choice').first();
  if (!(await c.isVisible().catch(() => false))) break;
  await c.click(); await w(250);
}
await dbg(() => { window.__ukl.events.off = true; });
await page.addStyleTag({ content: '.toasts{display:none!important}' });
// Tuesday lunchtime (daylight, shops open)
await dbg(() => {
  const u = window.__ukl;
  const t = u.london(Date.now() + u.getClockOffset());
  const cur = t.dayIdx * 1440 + t.hh * 60 + t.mm;
  let delta = 1 * 1440 + 12 * 60 + 30 - cur;
  if (delta <= 0) delta += 7 * 1440;
  u.setClockOffset(u.getClockOffset() + delta * 60000);
});
await w(900);
for (let i = 0; i < 6; i++) {
  const c = page.locator('.event-card .event-choice').first();
  if (!(await c.isVisible().catch(() => false))) break;
  await c.click(); await w(250);
}
// high street, default zoom
await dbg(() => { const e = window.__ukl.engine; e.teleport(16.5, 19.2); e.setZoomFactor(1); e.touch(); });
await w(1100);
await shot('street-default');
// zoomed out — labels should fade
await dbg(() => { const e = window.__ukl.engine; e.setZoomFactor(0.65); e.touch(); });
await w(900);
await shot('street-zoomout');
// zoomed right in — sharpness test
await dbg(() => { const e = window.__ukl.engine; e.setZoomFactor(1.7); e.touch(); });
await w(900);
await shot('street-zoomin');
// inside Crumbs (bakery interior)
await dbg(() => { const e = window.__ukl.engine; e.setZoomFactor(1); e.teleport(9.5, 18.6); e.touch(); });
await w(600);
await btn(/(?:Enter|Go in) Crumbs/).click();
await w(1200);
await page.keyboard.press('Escape');
await w(500);
await shot('interior-crumbs');
const info = await dbg(() => {
  const e = window.__ukl.engine;
  const c = document.querySelector('canvas');
  return { canvasW: c.width, canvasH: c.height, dpr: window.devicePixelRatio, inside: !!e.inside };
});
console.log(JSON.stringify({ info, errors: errors.slice(0, 5) }));
await browser.close();

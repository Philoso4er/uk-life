import { chromium } from 'playwright-core';
import fs from 'node:fs';
const OUT = process.argv[2]; const PREFIX = process.argv[3] || 'after';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const w = ms => page.waitForTimeout(ms);
await page.goto('http://localhost:4173/?debug=1');
await page.evaluate(() => localStorage.clear());
await page.reload(); await w(1200);
await page.getByRole('button', { name: /Move to Peckwell/ }).first().click(); await w(300);
await page.getByLabel('Character name').fill('Dee');
await page.getByRole('button', { name: /Move to Peckwell →/ }).click(); await w(1600);
for (let i=0;i<6;i++){ const c=page.locator('.event-card .event-choice').first(); if(!(await c.isVisible().catch(()=>false)))break; await c.click(); await w(250); }
await page.evaluate(() => { window.__ukl.events.off = true; });
const skip = page.getByRole('button', { name: 'Skip' });
if (await skip.isVisible().catch(()=>false)) await skip.click();
const setClock = (day, hh, mm=0) => page.evaluate(([day,hh,mm]) => { const u=window.__ukl; const t=u.london(Date.now()+u.getClockOffset()); const cur=t.dayIdx*1440+t.hh*60+t.mm; let d=day*1440+hh*60+mm-cur; if(d<=0)d+=7*1440; u.setClockOffset(u.getClockOffset()+d*60000); }, [day,hh,mm]);
await setClock(2, 10, 30); await w(500);
for (let i=0;i<6;i++){ const c=page.locator('.event-card .event-choice').first(); if(!(await c.isVisible().catch(()=>false)))break; await c.click(); await w(200); }
await page.evaluate(() => {
  const e = window.__ukl.engine; const s = e.save;
  s.money = 9000; s.home = 'studio'; s.ownsHome = true; s.rent = 0;
  if (s.cityLife?.peckwell) Object.assign(s.cityLife.peckwell, { home:'studio', ownsHome:true, rent:0 });
  s.tier3.showcase.furniture = ['plant','rug2','books','art','sofa2','console','desk2','piano','lamp','poster','curtains','armchair','dining','wardrobe','aquarium','gaming','speaker','bed2','kitchen2','mirror2','plants2','rug3','tv2','fire2'];
  s.tier3.showcase.wall = 'teal'; s.tier3.showcase.floor = 'herringbone'; s.tier3.showcase.theme = 'naija'; s.tier3.showcase.lighting = 'warm';
  delete s.tier3.showcase.layout;
  e.teleport(20.5, 19.2); e.setZoomFactor(1); e.touch();
});
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-street.png` });
// fps sample over 2s of rAF
const fps = await page.evaluate(() => new Promise(res => { let n=0; const t0=performance.now(); const f=()=>{ n++; if(performance.now()-t0<2000) requestAnimationFrame(f); else res(Math.round(n/((performance.now()-t0)/1000))); }; requestAnimationFrame(f); }));
await page.evaluate(() => { const e=window.__ukl.engine; e.enterBuilding(window.__ukl.building('victoria')); e.setZoomFactor(0.85); e.touch(); });
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-home-interior.png` });
await page.evaluate(() => { const e=window.__ukl.engine; e.exitScene?.(); e.enterBuilding(window.__ukl.building('crumbs')); e.setZoomFactor(0.9); e.touch(); });
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-shop-interior.png` });
await page.evaluate(() => { const e=window.__ukl.engine; e.exitScene?.(); e.teleport(20.5, 19.2); e.setZoomFactor(1); e.touch(); });
await setClock(2, 21, 30); await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-night.png` });
await setClock(3, 17, 45); await w(600);
for (let i=0;i<6;i++){ const c=page.locator('.event-card .event-choice').first(); if(!(await c.isVisible().catch(()=>false)))break; await c.click(); await w(250); }
await w(500);
await page.screenshot({ path: `${OUT}/${PREFIX}-dusk.png` });
console.log(JSON.stringify({ fps, errors: errors.slice(0,5) }));
await browser.close();

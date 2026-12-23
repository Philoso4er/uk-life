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
// Tuesday lunchtime
await page.evaluate(() => { const u=window.__ukl; const t=u.london(Date.now()+u.getClockOffset()); const cur=t.dayIdx*1440+t.hh*60+t.mm; let d=1*1440+12*60+30-cur; if(d<=0)d+=7*1440; u.setClockOffset(u.getClockOffset()+d*60000); });
await w(600);
for (let i=0;i<6;i++){ const c=page.locator('.event-card .event-choice').first(); if(!(await c.isVisible().catch(()=>false)))break; await c.click(); await w(200); }
// Seed an owned, decorated studio (ids that exist in both builds where possible; new ids ignored pre-overhaul by layout repair? furniture list raw)
await page.evaluate(() => {
  const e = window.__ukl.engine; const s = e.save;
  s.money = 9000; s.home = 'studio'; s.ownsHome = true; s.rent = 0;
  if (s.cityLife?.peckwell) Object.assign(s.cityLife.peckwell, { home:'studio', ownsHome:true, rent:0 });
  const all = ['plant','rug2','books','art','sofa2','console','desk2','piano','lamp','poster','curtains','armchair','dining','wardrobe','aquarium','gaming','speaker','bed2','kitchen2','mirror2','plants2','rug3','tv2','fire2'];
  s.tier3.showcase.furniture = all;
  s.tier3.showcase.wall = 'teal';
  s.tier3.showcase.floor = 'herringbone';
  s.tier3.showcase.theme = 'naija';
  s.tier3.showcase.lighting = 'warm';
  delete s.tier3.showcase.layout;
  e.teleport(16.5, 19.2); e.setZoomFactor(0.8); e.touch();
});
await w(1000);
await page.screenshot({ path: `${OUT}/${PREFIX}-home-marker.png` });
// near home exterior
await page.evaluate(() => { const e=window.__ukl.engine; e.teleport(37.5, 12.5); e.setZoomFactor(1); e.touch(); });
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-home-exterior.png` });
// RoomView in phone
await page.evaluate(() => window.__ukl.setPhone('stuff'));
await w(900);
const room = page.locator('.room-view');
await room.scrollIntoViewIfNeeded().catch(()=>{});
await w(500);
await page.screenshot({ path: `${OUT}/${PREFIX}-room.png` });
await page.evaluate(() => window.__ukl.setPhone(null));
await w(400);
// walk-in interior
await page.evaluate(() => { const e=window.__ukl.engine; e.enterBuilding(window.__ukl.building('victoria')); e.setZoomFactor(0.85); e.touch(); });
await w(1000);
await page.screenshot({ path: `${OUT}/${PREFIX}-interior.png` });
// wants/fears + daily hustles (Today), shifts board (Work), place sheet
await page.evaluate(() => { const e=window.__ukl.engine; e.exitScene?.(); e.save.hunger=18; e.save.money=42; e.touch(); window.__ukl.setPhone('today'); });
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-wants.png` });
await page.evaluate(() => window.__ukl.setPhone('work'));
await w(900);
await page.screenshot({ path: `${OUT}/${PREFIX}-shifts.png` });
await page.evaluate(() => { window.__ukl.setPhone(null); const e=window.__ukl.engine; e.teleport(20.5, 19.2); e.touch(); });
await w(600);
// tap the cafe building on screen centre-ish via engine interact hook if present
await page.evaluate(() => { const b=window.__ukl.building('crumbs') || window.__ukl.building('kwik'); window.__ukl.setDialog({kind:'building', b}); });
await w(800);
await page.screenshot({ path: `${OUT}/${PREFIX}-place-sheet.png` });
console.log(JSON.stringify({ errors: errors.slice(0,5) }));
await browser.close();

// Wants & fears: one clear "what do I want / what am I worried about"
// read of the save, so the HUD/phone can point at the next useful thing
// instead of leaving the player staring at five bars.
import type { SaveState } from './types';

export interface WantFear { emoji: string; label: string; hint: string; go: 'home' | 'food' | 'work' | 'social' | 'wash' | 'warm' | 'none' }

export const NEED_DEFS = [
  ['energy', '⚡', 'Energy'], ['hunger', '🍔', 'Fullness'], ['social', '💬', 'Social'],
  ['hygiene', '🫧', 'Hygiene'], ['warmth', '🧣', 'Warmth'],
] as const;

export function lowestNeed(s: SaveState): { key: string; emoji: string; label: string; value: number } {
  const sorted = NEED_DEFS.map(([key, emoji, label]) => ({ key, emoji, label, value: s[key] })).sort((a, b) => a.value - b.value);
  return sorted[0];
}

export function wantsFears(s: SaveState): { want: WantFear; fear: WantFear; lowest: ReturnType<typeof lowestNeed> } {
  const lowest = lowestNeed(s);
  let want: WantFear;
  if (s.hunger < 35) want = { emoji: '🍔', label: 'Want: a proper feed', hint: 'Fullness is low — eat before you faint dramatically.', go: 'food' };
  else if (s.energy < 30) want = { emoji: '🛏️', label: 'Want: sleep', hint: 'Energy is on fumes. Home, bed, no doomscrolling.', go: 'home' };
  else if (!s.job) want = { emoji: '💼', label: 'Want: a job', hint: 'No income yet — Jobcentre Minus has shifts going.', go: 'work' };
  else if (s.social < 35) want = { emoji: '💬', label: 'Want: people', hint: 'Social battery is flat — pub, mates, Natter.', go: 'social' };
  else if (s.hygiene < 35) want = { emoji: '🚿', label: 'Want: a shower', hint: 'You can smell yourself. That is the warning.', go: 'wash' };
  else if (s.warmth < 35) want = { emoji: '🧣', label: 'Want: warm & dry', hint: 'Get indoors, heating on, dry socks.', go: 'warm' };
  else if (s.home === 'sofa') want = { emoji: '🏠', label: 'Want: your own place', hint: 'The sofa is free, but it is not yours. Fleecems Lettings → Homes.', go: 'none' };
  else want = { emoji: '✨', label: 'Want: a good day', hint: 'Needs are fine — daily hustles, a shift, or decorate.', go: 'none' };

  let fear: WantFear;
  if (s.arrears > 0) fear = { emoji: '⚠️', label: 'Fear: arrears', hint: 'A missed payment. Another missed rent/mortgage and the home is at risk.', go: 'work' };
  else if (s.home !== 'sofa' && s.meter <= 0) fear = { emoji: '🔌', label: 'Fear: meter on emergency', hint: 'Top up the electric key at Kwik Mart before it cuts out.', go: 'none' };
  else if (s.money < 20) fear = { emoji: '💷', label: 'Fear: skint', hint: `Only £${Math.max(0, Math.floor(s.money))} left. A shift fixes this fastest.`, go: 'work' };
  else if (lowest.value < 20) fear = { emoji: '🚨', label: `Fear: ${lowest.label.toLowerCase()} crash`, hint: `${lowest.emoji} ${lowest.label} is at ${Math.round(lowest.value)}/100. Sort it now.`, go: want.go };
  else if (s.damp >= 60 && s.home !== 'sofa') fear = { emoji: '🍄', label: 'Fear: the damp', hint: 'Kevin the mould is thriving. Bleach it at home.', go: 'home' };
  else fear = { emoji: '😌', label: 'Fear: nothing major', hint: 'Bills covered, needs steady. Enjoy it while it lasts.', go: 'none' };
  return { want, fear, lowest };
}

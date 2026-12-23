import { useMemo, useState } from 'react';
import type { CityDef } from '../game/city';
import { lifeCardFor, lifeCardText, type LifeCard as LifeCardData } from '../game/lifecard';
import type { SaveState } from '../game/types';
import { track } from '../game/analytics';
import { avatarUrl } from './avatarUrl';

/** Draw the card as a 1080x1350 PNG (portrait, made for sharing). */
async function renderCardPng(card: LifeCardData, save: SaveState): Promise<Blob | null> {
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#101523');
  bg.addColorStop(1, '#1d2a4a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 0, W, 18);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 44px Rubik, system-ui, sans-serif';
  ctx.fillText('🎲 UK LIFE', 72, 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 92px Rubik, system-ui, sans-serif';
  ctx.fillText(card.title, 72, 230);
  ctx.font = '600 46px Rubik, system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText(`${card.name} · ${card.cityName}`, 72, 300);

  // avatar portrait, top right
  try {
    const img = new Image();
    img.src = avatarUrl(save.avatar, 220);
    await img.decode();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(W - 292, 70, 220, 220, 36);
    ctx.clip();
    ctx.fillStyle = '#2b3550';
    ctx.fillRect(W - 292, 70, 220, 220);
    ctx.drawImage(img, W - 292, 70, 220, 220);
    ctx.restore();
  } catch {
    /* portrait is a bonus; the card works without it */
  }

  let y = 410;
  const section = (label: string, lines: string[]) => {
    ctx.fillStyle = '#ffd23f';
    ctx.font = '800 36px Rubik, system-ui, sans-serif';
    ctx.fillText(label, 72, y);
    y += 58;
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 42px Rubik, system-ui, sans-serif';
    for (const line of lines) {
      // crude wrap: shrink long lines instead of overflowing the card
      let size = 42;
      ctx.font = `500 ${size}px Rubik, system-ui, sans-serif`;
      while (ctx.measureText(line).width > W - 144 && size > 26) {
        size -= 2;
        ctx.font = `500 ${size}px Rubik, system-ui, sans-serif`;
      }
      ctx.fillText(line, 72, y);
      y += 56;
    }
    y += 34;
  };
  section('STARTING HAND', card.hand);
  section('✨ TRAIT', [card.trait]);
  section('🌧️ CURSE', [card.curse]);
  section('🍀 LUCKY CHARM', [card.charm]);

  ctx.fillStyle = '#ffd23f';
  ctx.font = '800 54px Rubik, system-ui, sans-serif';
  ctx.fillText(`Starting luck: ${card.luck}/100`, 72, H - 150);
  ctx.fillStyle = '#cfe3ff';
  ctx.font = '600 38px Rubik, system-ui, sans-serif';
  ctx.fillText('Roll your own at uklife.vercel.app', 72, H - 84);
  return new Promise((resolve) => c.toBlob(resolve, 'image/png'));
}

export function LifeCard({ save, city, toast }: { save: SaveState; city: CityDef; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const card = useMemo(() => lifeCardFor(save, city), [save, city]);
  const [busy, setBusy] = useState(false);

  const share = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const text = lifeCardText(card);
      const blob = await renderCardPng(card, save);
      const file = blob ? new File([blob], 'my-uk-life-card.png', { type: 'image/png' }) : null;
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (file && nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], title: card.title, text });
        track('life_card_shared', { method: 'file' });
      } else if (nav.share) {
        await nav.share({ title: card.title, text, url: 'https://uklife.vercel.app' });
        track('life_card_shared', { method: 'text' });
      } else if (blob) {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'my-uk-life-card.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast('Card downloaded — post it wherever.', 'good');
        track('life_card_shared', { method: 'download' });
      }
    } catch (e) {
      // user cancelled the share sheet: not an error worth a toast
      if ((e as Error)?.name !== 'AbortError') toast('Sharing didn’t work here — try Copy text.', 'bad');
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(lifeCardText(card));
      toast('Life card copied. Paste it anywhere.', 'good');
      track('life_card_shared', { method: 'copy' });
    } catch {
      toast('Copy blocked by the browser, sorry.', 'bad');
    }
  };

  return (
    <div className="life-card-share">
      <div className="life-card-preview" aria-label={`${card.title} starting-roll card`}>
        <div className="life-card-head">
          <img src={avatarUrl(save.avatar, 72)} width={72} height={72} alt="" />
          <div>
            <b>🎲 {card.title}</b>
            <span>{card.name} · {card.cityName}</span>
          </div>
          <span className="life-card-luck" title="Starting luck (flavour only)">{card.luck}/100</span>
        </div>
        <ul className="life-card-hand">
          {card.hand.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
        <p>✨ {card.trait}</p>
        <p>🌧️ {card.curse}</p>
        <p>🍀 {card.charm}</p>
      </div>
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => void share()} disabled={busy}>
          {busy ? 'Making card…' : '📤 Share my life card'}
        </button>
        <button className="btn btn-ghost" onClick={() => void copy()}>
          Copy text
        </button>
      </div>
      <p className="muted small">Your starting roll — same card every time, luck is flavour only. Screenshot-friendly on purpose.</p>
    </div>
  );
}

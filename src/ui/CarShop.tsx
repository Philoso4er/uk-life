// 📱 Amazin' → Motors: buy/trade-in/sell/repair your car, settle its bills.
// Rendered inside the Shop app (Phone.tsx) as its own section; the same core
// functions power the bus-garage door menu in every city (game/cars.ts).
import { useState } from 'react';
import { CARS, buyCar, carBillsDue, carBuyCost, carOf, carRepairCost, carResale, payCarBills, repairCar, sellCar } from '../game/cars';
import { money, writeSave, type GameEvent } from '../game/economy';
import { sfx } from '../game/audio';
import type { Engine } from '../game/engine';

export function CarShop({ engine, onEvents, toast }: { engine: Engine; onEvents: (ev: GameEvent[]) => void; toast: (t: string, tone?: 'good' | 'bad' | 'info') => void }) {
  const save = engine.save;
  const [, force] = useState(0);
  const mine = carOf(save);
  const act = (fn: (out: GameEvent[]) => string | null) => {
    const out: GameEvent[] = [];
    const why = fn(out);
    if (why) return toast(why, 'bad');
    sfx.till();
    onEvents(out);
    writeSave(save);
    engine.touch();
    force((n) => n + 1);
  };
  return (
    <>
      <div className="section-label">🚗 Motors — AutoFlogger</div>
      <p className="muted small">
        A car gets you about town faster and UK city trips cost petrol instead of the £24.50 train (Lagos is still a flight).
        Monday bills apply: miss three weeks and the clampers take it. Also at any bus garage/depot door.
      </p>
      {mine ? (
        <div className="stats">
          <div className="uc-head">{mine.def.emoji} Your {mine.def.name}</div>
          <div className="stat-row"><span className="muted">Condition</span><span>{Math.round(mine.car.condition)}%{mine.car.condition <= 0 ? ' — won’t start!' : mine.car.condition < 25 ? ' — repair soon' : ''}</span></div>
          <div className="stat-row"><span className="muted">Bills</span><span>{money(mine.def.upkeep)}/wk every Monday{mine.car.unpaid ? ` · ${money(carBillsDue(save))} OVERDUE (${mine.car.unpaid}/3 misses)` : ''}</span></div>
          <div className="stat-row"><span className="muted">Perks</span><span>{mine.car.condition > 0 && !mine.car.unpaid ? `Town speed ×${mine.def.speed} · intercity petrol ${money(mine.def.petrol)}` : 'Off the road — repair/settle bills to get them back'}</span></div>
          <div className="stat-row"><span className="muted">Resale value</span><span>{money(Math.max(0, carResale(save) - carBillsDue(save)))}</span></div>
          <div className="item-fx">
            {mine.car.condition < 100 ? (
              <button className="btn btn-ghost" disabled={save.money < carRepairCost(save)} onClick={() => act((out) => repairCar(save, out))}>
                🔧 Repair · {money(carRepairCost(save))}
              </button>
            ) : null}
            {mine.car.unpaid ? (
              <button className="btn btn-primary" disabled={save.money < carBillsDue(save)} onClick={() => act((out) => payCarBills(save, out))}>
                🧾 Settle bills · {money(carBillsDue(save))}
              </button>
            ) : null}
            <button className="btn btn-ghost" onClick={() => act((out) => sellCar(save, out))}>
              Sell · {money(Math.max(0, carResale(save) - carBillsDue(save)))}
            </button>
          </div>
        </div>
      ) : null}
      <ul className="item-list shop-list">
        {CARS.map((def) => {
          const owned = mine?.def.id === def.id;
          const cost = carBuyCost(save, def.id);
          return (
            <li key={def.id} className="item">
              <div className="shop-emoji">{def.emoji}</div>
              <div className="item-main">
                <div className="item-name">{def.name}</div>
                <div className="item-note">{def.blurb}</div>
                <div className="item-fx">
                  <span className="fx up">Town speed ×{def.speed}</span>
                  <span className="fx">Petrol {money(def.petrol)}/trip</span>
                  <span className="fx">Bills {money(def.upkeep)}/wk</span>
                  {def.clout >= 4 ? <span className="fx up">Natter clout</span> : null}
                </div>
              </div>
              <button
                className={'btn ' + (owned ? 'btn-ghost' : 'btn-primary')}
                disabled={owned || cost > save.money}
                onClick={() => act((out) => buyCar(save, def.id, out))}
              >
                {owned ? 'Yours' : mine ? (cost <= 0 ? `Trade in · +${money(-cost)}` : `Trade in · ${money(cost)}`) : money(def.price)}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

import { describe, expect, it } from 'vitest';
import { actionsFor, placeOpen } from '../game/actions';
import { interiorFor, interiorsForCity, INTERIOR_TEMPLATES } from '../game/interiors';
import { PECKWELL } from '../game/cities/peckwell';
import { venueOf, type Building, type CityDef } from '../game/city';
import { london } from '../game/time';

// A pretend second city: same templates, different building ids/names/flavour.
const boroBakery: Building = {
  id: 'crumbs-boro', name: 'Crumbs & Co. (Boro branch)', sign: 'CRUMBS & CO.', kind: 'bakery',
  x: 0, y: 0, w: 5, h: 5, door: 2, facade: '#26498c', roof: '#5a5a62', signBg: '#26498c', signFg: '#ffd23f', blurb: '',
};
const boroPub: Building = { ...boroBakery, id: 'su-bar', name: 'The Terrace-ish', kind: 'pub' };
const boro: CityDef = {
  ...PECKWELL,
  id: 'middlesbrough',
  buildings: [boroBakery, boroPub],
  places: [boroBakery, boroPub],
  economy: { ...PECKWELL.economy, pint: 3.5, currencyLabel: 'bus pass' },
  actionFlavour: { pint: { note: '£3.50. The North.', cost: 3.5 } },
  interiorFlavour: { 'su-bar': { title: 'The SU Bar', wallC: '#123456' } },
  channel: 'uklife:middlesbrough',
};

describe('venue templates (stage 2)', () => {
  it('a bakery in another city gets the bakery action set', () => {
    const ids = actionsFor(boroBakery, undefined, boro).map((a) => a.id);
    expect(ids).toEqual(actionsFor('crumbs', 'bakery').map((a) => a.id));
    expect(ids).toContain('sroll');
  });

  it('city flavour overrides template wording and price', () => {
    const pint = actionsFor(boroPub, undefined, boro).find((a) => a.id === 'pint')!;
    expect(pint.cost).toBe(3.5);
    expect(pint.note).toMatch(/North/);
    const peckPint = actionsFor('pub', 'pub').find((a) => a.id === 'pint')!;
    expect(peckPint.cost).toBe(7.2);
    expect(peckPint.note).toMatch(/7\.20/);
  });

  it('building-restricted one-offs stay on their own door', () => {
    expect(actionsFor('terrace1', 'decor').map((a) => a.id)).toEqual(['bell1']);
    expect(actionsFor('terrace2', 'decor').map((a) => a.id)).toEqual(['bell2']);
  });

  it('interior template follows the venue, flavour tweaks the room', () => {
    const room = interiorFor(boroBakery, null, boro)!;
    expect(room.id).toBe('crumbs-boro');
    expect(room.title).toBe('Crumbs & Co. (Boro branch)');
    expect(room.uses.map((u) => u.id)).toEqual(interiorFor(PECKWELL.places.find((b) => b.id === 'crumbs')!, null)!.uses.map((u) => u.id));
    const pub = interiorsForCity(boro)['su-bar'];
    expect(pub.title).toBe('The SU Bar');
    expect(pub.wallC).toBe('#123456');
    // cached identity
    expect(interiorsForCity(boro)['su-bar']).toBe(pub);
  });

  it('every Peckwell venue with actions has a template or is outdoors/menu-only', () => {
    for (const b of PECKWELL.buildings) {
      if (b.kind === 'home' || venueOf(b) === 'terrace') continue;
      expect(INTERIOR_TEMPLATES[venueOf(b)], b.id).toBeTruthy();
    }
  });

  it('placeOpen resolves building id and venue alike', () => {
    const mon10 = london(Date.UTC(2026, 6, 13, 9, 0)); // Mon 10:00 BST
    const mon8 = london(Date.UTC(2026, 6, 13, 7, 0)); // Mon 08:00 BST
    expect(placeOpen('jobcentre', mon10)).toBe(true);
    expect(placeOpen('jobcentre', mon8)).toBe(false);
    expect(placeOpen('pub', mon8)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import { titlePicker } from '../ui/titlePicker';
import { newSave } from '../game/economy';
import { randomAvatar } from '../game/avatar';

describe('title city picker', () => {
  it('defaults to Peckwell with no save and no travel note', () => {
    const p = titlePicker(null, 'peckwell');
    expect(p.selected.id).toBe('peckwell');
    expect(p.travelling).toBe(false);
    expect(p.note).toBeNull();
    expect(p.newLabel).toBe('Move to Peckwell');
  });

  it('carry-on in your own city is not travel; another city spells the trip out', () => {
    const save = newSave('Dee', randomAvatar(), 'middlesbrough');
    const home = titlePicker(save, 'middlesbrough');
    expect(home.travelling).toBe(false);
    expect(home.carryLabel).toBe('Carry on in Boro');
    expect(home.newLabel).toBe('New character in Boro');

    const away = titlePicker(save, 'peckwell'); // Peckwell is the default selection
    expect(away.travelling).toBe(true);
    expect(away.carryLabel).toContain('Travel to Peckwell as Dee');
    expect(away.newLabel).toBe('New character in Peckwell');
    expect(away.note).toContain('Boro home and job stay saved');
    expect(away.note).toContain('starts fresh in Peckwell');
  });

  it('unknown or unavailable selections fall back to a playable city', () => {
    expect(titlePicker(null, 'atlantis').selected.available).toBe(true);
    const options = [
      { id: 'soon', name: 'Soon', shortName: 'Soon', tagline: '', available: false },
      { id: 'peckwell', name: 'Peckwell', shortName: 'Peckwell', tagline: '', available: true },
    ];
    expect(titlePicker(null, 'soon', options).selected.id).toBe('peckwell');
  });
});

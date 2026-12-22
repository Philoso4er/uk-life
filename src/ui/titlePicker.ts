// Title-screen city picker logic, kept pure so it can be tested without
// rendering: which city is selected, whether "carry on" means travelling
// your existing character there, and the exact button/note wording that
// keeps carry-on vs new-character obvious.
import { CITY_OPTIONS, type CityOption } from '../game/cities';
import type { SaveState } from '../game/types';

export interface TitlePicker {
  selected: CityOption;
  /** existing character would travel to a different city on carry-on */
  travelling: boolean;
  carryLabel: string;
  newLabel: string;
  /** one-line explainer under the picker (null when there's nothing to explain) */
  note: string | null;
}

export function titlePicker(save: SaveState | null, cityId: string, options: CityOption[] = CITY_OPTIONS): TitlePicker {
  const selected = options.find((c) => c.id === cityId && c.available) ?? options.find((c) => c.available) ?? options[0];
  const saveCity = save ? options.find((c) => c.id === save.city) : undefined;
  const travelling = !!save && !!saveCity && saveCity.id !== selected.id;
  return {
    selected,
    travelling,
    carryLabel: travelling ? `🚆 Travel to ${selected.shortName} as ${save!.name}` : `Carry on in ${selected.shortName}`,
    newLabel: save ? `New character in ${selected.shortName}` : `Move to ${selected.shortName}`,
    note: travelling
      ? `One character, free travel: ${save!.name} moves to ${selected.shortName}; their ${saveCity!.shortName} home and job stay saved for the trip back. A new character starts fresh in ${selected.shortName} instead.`
      : save
        ? `${save.name} is in ${selected.shortName}. Pick another city to travel there, or start a new character.`
        : null,
  };
}

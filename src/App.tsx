import { useEffect, useState } from 'react';
import { loadSave, newSave, switchCity, writeSave } from './game/economy';
import { ACTIVE_CITY, cityById, isKnownCity } from './game/cities';
import type { SaveState } from './game/types';
import { Title } from './ui/Title';
import { Creator } from './ui/Creator';
import { Game } from './ui/Game';
import { cleanName } from './net/filter';
import { accountSync } from './net/sync';
import { track } from './game/analytics';
import { checkoutReturnState } from './game/monetisation';

type Screen = 'title' | 'create' | 'game';

export default function App() {
  const [save, setSave] = useState<SaveState | null>(() => loadSave());
  // Returning from Stripe checkout resumes the life you left — same
  // character, same city — instead of dumping you on the title screen.
  // The return URL itself credits nothing; Game polls /api/entitlements
  // and only the webhook-verified receipt credits/activates.
  const [checkoutReturn] = useState(() => checkoutReturnState(window.location.search));
  const [screen, setScreen] = useState<Screen>(() => (save && checkoutReturn !== 'none' ? 'game' : 'title'));
  // Peckwell is the default selection; the picker spells out when carry-on means travelling there
  const [cityId, setCityId] = useState<string>(() => (save && checkoutReturn !== 'none' ? save.city : ACTIVE_CITY.id));
  const [saveEpoch, setSaveEpoch] = useState(0);
  useEffect(() => {
    if (checkoutReturn !== 'none') {
      // Strip ?checkout=… so a refresh/share doesn't replay the return.
      const u = new URL(window.location.href);
      u.searchParams.delete('checkout');
      window.history.replaceState(null, '', u.toString());
    }
    track('app_open', { returning: !!save });
    accountSync.onSaveReplaced = (s) => {
      setSave(s);
      setCityId(s.city);
      setSaveEpoch((n) => n + 1); // remount Game with the downloaded life
    };
    void accountSync.init({ deferChoicePrompt: checkoutReturn !== 'none' });
  }, []);

  if (screen === 'title')
    return (
      <Title
        save={save}
        cityId={cityId}
        onSelectCity={setCityId}
        onContinue={() => {
          // one character, free travel: picking another playable city on the
          // title screen moves you there (per-city life is restored)
          if (save && isKnownCity(cityId) && cityId !== save.city) {
            switchCity(save, cityById(cityId));
            writeSave(save);
            setSave({ ...save });
          }
          setScreen('game');
        }}
        onNew={() => setScreen('create')}
      />
    );
  if (screen === 'create' || !save)
    return (
      <Creator
        mode="new"
        city={cityById(cityId)}
        initial={save?.avatar}
        initialName={save?.name}
        onBack={() => setScreen('title')}
        onDone={(name, avatar) => {
          track('character_created', { city: cityId });
          const s = newSave(cleanName(name), avatar, cityId);
          writeSave(s);
          setSave(s);
          setScreen('game');
        }}
      />
    );
  return (
    <Game
      key={`${save.city}:${save.id}:${saveEpoch}`}
      save={save}
      checkoutReturn={checkoutReturn}
      onQuit={() => {
        const s = loadSave();
        setSave(s);
        if (s) setCityId(s.city);
        setScreen('title');
      }}
      onTravelCity={(destId) => {
        if (!isKnownCity(destId)) return;
        switchCity(save, cityById(destId));
        writeSave(save);
        setCityId(destId);
        setSave({ ...save }); // key change remounts Game in the new city
      }}
    />
  );
}

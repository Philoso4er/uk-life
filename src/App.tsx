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

type Screen = 'title' | 'create' | 'game';

export default function App() {
  const [save, setSave] = useState<SaveState | null>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('title');
  // Peckwell is the default selection; the picker spells out when carry-on means travelling there
  const [cityId, setCityId] = useState<string>(ACTIVE_CITY.id);
  const [saveEpoch, setSaveEpoch] = useState(0);
  useEffect(() => {
    track('app_open', { returning: !!save });
    accountSync.onSaveReplaced = (s) => {
      setSave(s);
      setCityId(s.city);
      setSaveEpoch((n) => n + 1); // remount Game with the downloaded life
    };
    void accountSync.init();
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

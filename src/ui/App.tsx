import { useCallback, useEffect, useState } from 'react';
import { type CardSetId, cardSetById } from '../domain/cardSets';
import { gridForLevel, pairsForGrid } from '../domain/levels';
import { type MemoryGame, isWon, newGame } from '../domain/memoryGame';
import { completeLevel } from '../domain/progress';
import type { Settings } from '../domain/settings';
import { strings } from '../i18n/i18n';
import { setReloadAllowed } from '../pwa/registerUpdates';
import { loadProgress, loadSettings, saveProgress, saveSettings } from '../storage/local';
import { rng } from './random';
import { CardsScreen, type CardsSession } from './screens/CardsScreen';
import { ColorsScreen } from './screens/ColorsScreen';
import { HomeScreen } from './screens/HomeScreen';

type Screen = 'home' | 'cards' | 'colors';

let sessionCount = 0;

function deal(level: number, cardSet: CardSetId): CardsSession {
  const game = newGame(pairsForGrid(gridForLevel(level)), cardSetById(cardSet).images.length, rng);
  return { id: ++sessionCount, level, cardSet, game };
}

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [progress, setProgress] = useState(loadProgress);
  const [screen, setScreen] = useState<Screen>('home');
  const [session, setSession] = useState<CardsSession | null>(null);
  const s = strings(settings.lang);

  useEffect(() => {
    document.documentElement.lang = settings.lang;
  }, [settings.lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Новая версия перезагружает страницу только на главном экране — партия не прерывается (FR-019).
    setReloadAllowed(screen === 'home');
  }, [screen]);

  const changeSettings = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const startLevel = (level: number) => {
    setSession(deal(level, settings.cardSet));
    setScreen('cards');
  };

  const openCards = () => {
    // Начатое поле продолжается, если не изменились уровень и набор картинок (FR-013).
    const resumable =
      session && session.level === progress.level && session.cardSet === settings.cardSet && !isWon(session.game);
    if (resumable) setScreen('cards');
    else startLevel(progress.level);
  };

  const resetProgress = () => {
    if (!window.confirm(s.resetConfirm)) return;
    const next = { level: 1 };
    setProgress(next);
    saveProgress(next);
  };

  const onGameChange = useCallback((game: MemoryGame) => setSession((prev) => prev && { ...prev, game }), []);

  const onWin = (level: number) => {
    const next = completeLevel(progress, level);
    setProgress(next);
    saveProgress(next);
  };

  if (screen === 'cards' && session) {
    return (
      <CardsScreen
        key={session.id}
        session={session}
        s={s}
        soundOn={settings.sound}
        onGameChange={onGameChange}
        onWin={onWin}
        onRestart={() => startLevel(session.level)}
        onNext={() => startLevel(progress.level)}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'colors') {
    // Раунд не сохраняется: при каждом входе — новый (spec 002, Edge Cases).
    return <ColorsScreen s={s} soundOn={settings.sound} onMenu={() => setScreen('home')} />;
  }

  return (
    <HomeScreen
      s={s}
      settings={settings}
      progress={progress}
      onPlayCards={openCards}
      onPlayColors={() => setScreen('colors')}
      onResetProgress={resetProgress}
      onSettingsChange={changeSettings}
    />
  );
}

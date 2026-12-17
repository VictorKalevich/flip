import { useCallback, useEffect, useState } from 'react';
import { type CardSetId, cardSetById } from '../domain/cardSets';
import { gridForLevel, pairsForGrid } from '../domain/levels';
import { type MemoryGame, isWon, newGame } from '../domain/memoryGame';
import { completeLevel } from '../domain/progress';
import { type GameKey, gameToResume, rememberGame } from '../domain/recentGames';
import type { Settings } from '../domain/settings';
import { type SudokuGame, isAssisted, newSudokuGame } from '../domain/sudokuGame';
import { type SudokuPuzzle, type SudokuSearch, runSearch, searchSudoku } from '../domain/sudokuGenerator';
import { addPlayed, addResult } from '../domain/sudokuStats';
import { strings } from '../i18n/i18n';
import { setReloadAllowed } from '../pwa/registerUpdates';
import { canKeepAwake, useWakeLock } from '../pwa/wakeLock';
import {
  loadProgress,
  loadRecentGames,
  loadSettings,
  loadSudokuGames,
  loadSudokuStats,
  saveProgress,
  saveRecentGames,
  saveSettings,
  saveSudokuGames,
  saveSudokuStats,
} from '../storage/local';
import { rng } from './random';
import { CardsModeScreen } from './screens/CardsModeScreen';
import { CardsScreen, type CardsSession } from './screens/CardsScreen';
import { ColorsModeScreen } from './screens/ColorsModeScreen';
import { ColorsScreen } from './screens/ColorsScreen';
import { EquationsModeScreen } from './screens/EquationsModeScreen';
import { EquationsScreen } from './screens/EquationsScreen';
import { HomeScreen, type UnfinishedGame } from './screens/HomeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SudokuModeScreen } from './screens/SudokuModeScreen';
import { SudokuScreen } from './screens/SudokuScreen';
import { SudokuSearchScreen } from './screens/SudokuSearchScreen';
import { useTheme } from './themeMode';

type GameScreen = 'sudoku' | 'cards' | 'colors' | 'equations';
type Screen = 'home' | 'settings' | GameScreen | `${GameScreen}-mode` | 'sudoku-search';

const GAME_SCREENS: readonly Screen[] = ['sudoku', 'sudoku-search', 'cards', 'colors', 'equations'];
/** Столько судоку подбирается сразу по нажатию; дольше — на экране подбора. */
const QUICK_SEARCH_MS = 150;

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
  const [sudokuGames, setSudokuGames] = useState(loadSudokuGames);
  const [sudokuStats, setSudokuStats] = useState(loadSudokuStats);
  const [sudoku, setSudoku] = useState<{ id: number; game: SudokuGame } | null>(null);
  const [sudokuSearch, setSudokuSearch] = useState<SudokuSearch | null>(null);
  const [recentGames, setRecentGames] = useState(loadRecentGames);
  const s = strings(settings.lang);

  useTheme(settings.theme);
  useWakeLock(settings.keepAwake && GAME_SCREENS.includes(screen));

  useEffect(() => {
    document.documentElement.lang = settings.lang;
  }, [settings.lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Новая версия перезагружает страницу только вне игры — партия не прерывается (001 FR-019, 004).
    setReloadAllowed(!GAME_SCREENS.includes(screen));
  }, [screen]);

  const changeSettings = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  const remember = (key: GameKey) => {
    const next = rememberGame(recentGames, key);
    setRecentGames(next);
    saveRecentGames(next);
  };

  const openCards = () => {
    remember('cards');
    setScreen('cards');
  };

  const startLevel = (level: number) => {
    setSession(deal(level, settings.cardSet));
    openCards();
  };

  // Начатое поле продолжается, если не изменились уровень и набор картинок (001 FR-013).
  const resumable =
    !!session && session.level === progress.level && session.cardSet === settings.cardSet && !isWon(session.game);

  const playCards = () => {
    if (resumable) openCards();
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

  const { sudokuLevel } = settings;
  const savedSudoku = sudokuGames[sudokuLevel] ?? null;

  const openSudoku = (game: SudokuGame) => {
    setSudoku({ id: ++sessionCount, game });
    remember(`sudoku-${game.level}`);
    setScreen('sudoku');
  };

  const openNewSudoku = (puzzle: SudokuPuzzle) => openSudoku(newSudokuGame(puzzle));

  const startSudoku = () => {
    const search = searchSudoku(sudokuLevel, rng);
    const deadline = performance.now() + QUICK_SEARCH_MS;
    const puzzle = runSearch(search, () => performance.now() < deadline);
    if (puzzle) {
      openNewSudoku(puzzle);
    } else {
      setSudokuSearch(search);
      setScreen('sudoku-search');
    }
  };

  const keepSudoku = (game: SudokuGame) => {
    const next = { ...sudokuGames, [game.level]: game };
    setSudokuGames(next);
    saveSudokuGames(next);
  };

  const finishSudoku = (game: SudokuGame) => {
    const { [game.level]: _finished, ...next } = sudokuGames;
    setSudokuGames(next);
    saveSudokuGames(next);
    const stats = isAssisted(game)
      ? addPlayed(sudokuStats, game.level)
      : addResult(sudokuStats, game.level, Math.floor(game.elapsedMs / 1000));
    setSudokuStats(stats);
    saveSudokuStats(stats);
  };

  const unfinishedSudokus = Object.values(sudokuGames);
  const resumeKey = gameToResume(recentGames, [
    ...unfinishedSudokus.map((game) => `sudoku-${game.level}` as const),
    ...(resumable ? (['cards'] as const) : []),
  ]);
  const lastSudoku = unfinishedSudokus.find((game) => `sudoku-${game.level}` === resumeKey);
  const unfinished: UnfinishedGame | null = lastSudoku
    ? { game: 'sudoku', level: lastSudoku.level, elapsedMs: lastSudoku.elapsedMs }
    : resumeKey === 'cards'
      ? { game: 'cards', level: progress.level }
      : null;

  const resumeLast = () => {
    if (lastSudoku) {
      // «Новая игра» после решения и «‹» — того же уровня.
      changeSettings({ sudokuLevel: lastSudoku.level });
      openSudoku(lastSudoku);
    } else {
      openCards();
    }
  };

  if (screen === 'settings') {
    return (
      <SettingsScreen
        s={s}
        settings={settings}
        canKeepAwake={canKeepAwake}
        onSettingsChange={changeSettings}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'sudoku' && sudoku) {
    return (
      <SudokuScreen
        key={sudoku.id}
        s={s}
        soundOn={settings.sound}
        initialGame={sudoku.game}
        best={sudokuStats[sudoku.game.level].bestSeconds}
        onSave={keepSudoku}
        onFinish={finishSudoku}
        onNewGame={startSudoku}
        onBack={() => setScreen('sudoku-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'sudoku-search' && sudokuSearch) {
    return (
      <SudokuSearchScreen
        s={s}
        level={sudokuLevel}
        search={sudokuSearch}
        onFound={openNewSudoku}
        onBack={() => setScreen('sudoku-mode')}
      />
    );
  }

  if (screen === 'sudoku-mode') {
    return (
      <SudokuModeScreen
        s={s}
        level={sudokuLevel}
        stats={sudokuStats}
        saved={savedSudoku}
        onLevelChange={(level) => changeSettings({ sudokuLevel: level })}
        onStart={() => {
          if (!savedSudoku || window.confirm(s.newGameConfirm)) startSudoku();
        }}
        onResume={() => savedSudoku && openSudoku(savedSudoku)}
        onBack={() => setScreen('home')}
      />
    );
  }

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
        onBack={() => setScreen('cards-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'cards-mode') {
    return (
      <CardsModeScreen
        s={s}
        cardSet={settings.cardSet}
        progress={progress}
        resumable={resumable}
        onCardSetChange={(cardSet) => changeSettings({ cardSet })}
        onResetProgress={resetProgress}
        onPlay={playCards}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'colors') {
    // Раунд не сохраняется: при каждом входе — новый (spec 002, Edge Cases).
    return (
      <ColorsScreen
        s={s}
        soundOn={settings.sound}
        options={settings}
        onBack={() => setScreen('colors-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'colors-mode') {
    return (
      <ColorsModeScreen
        s={s}
        settings={settings}
        onSettingsChange={changeSettings}
        onStart={() => setScreen('colors')}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'equations') {
    return <EquationsScreen s={s} soundOn={settings.sound} options={settings} onBack={() => setScreen('equations-mode')} />;
  }

  if (screen === 'equations-mode') {
    return (
      <EquationsModeScreen
        s={s}
        settings={settings}
        onSettingsChange={changeSettings}
        onStart={() => setScreen('equations')}
        onBack={() => setScreen('home')}
      />
    );
  }

  return (
    <HomeScreen
      s={s}
      settings={settings}
      progress={progress}
      sudokuBest={sudokuStats[sudokuLevel].bestSeconds}
      unfinished={unfinished}
      onResume={resumeLast}
      onOpenSettings={() => setScreen('settings')}
      onOpenSudoku={() => setScreen('sudoku-mode')}
      onOpenCards={() => setScreen('cards-mode')}
      onOpenColors={() => setScreen('colors-mode')}
      onOpenEquations={() => setScreen('equations-mode')}
    />
  );
}

import { useEffect, useState } from 'react';
import { type GameKey, gameToResume, rememberGame } from '../domain/recentGames';
import type { Settings } from '../domain/settings';
import { type SudokuGame, isAssisted, newSudokuGame } from '../domain/sudokuGame';
import { type SudokuPuzzle, type SudokuSearch, runSearch, searchSudoku } from '../domain/sudokuGenerator';
import { addPlayed, addResult } from '../domain/sudokuStats';
import { strings } from '../i18n/i18n';
import { setReloadAllowed } from '../pwa/registerUpdates';
import { canKeepAwake, useWakeLock } from '../pwa/wakeLock';
import {
  loadRecentGames,
  loadSettings,
  loadSudokuGames,
  loadSudokuStats,
  saveRecentGames,
  saveSettings,
  saveSudokuGames,
  saveSudokuStats,
} from '../storage/local';
import { rng } from './random';
import { CardsModeScreen } from './screens/CardsModeScreen';
import { CardsScreen } from './screens/CardsScreen';
import { ColorsModeScreen } from './screens/ColorsModeScreen';
import { ColorsScreen } from './screens/ColorsScreen';
import { EquationsModeScreen } from './screens/EquationsModeScreen';
import { EquationsScreen } from './screens/EquationsScreen';
import { GeometryModeScreen } from './screens/GeometryModeScreen';
import { GeometryScreen } from './screens/GeometryScreen';
import { HomeScreen, type UnfinishedGame } from './screens/HomeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SudokuModeScreen } from './screens/SudokuModeScreen';
import { SudokuScreen } from './screens/SudokuScreen';
import { SudokuSearchScreen } from './screens/SudokuSearchScreen';
import { levelDetails } from './levelDetails';
import { useTheme } from './themeMode';
import { useCards } from './useCards';
import { useColors } from './useColors';
import { useEquations } from './useEquations';
import { useGeometry } from './useGeometry';

type GameScreen = 'sudoku' | 'cards' | 'colors' | 'equations' | 'geometry';
type Screen = 'home' | 'settings' | GameScreen | `${GameScreen}-mode` | 'sudoku-search';

const GAME_SCREENS: readonly Screen[] = ['sudoku', 'sudoku-search', 'cards', 'colors', 'equations', 'geometry'];
/** Столько судоку подбирается сразу по нажатию; дольше — на экране подбора. */
const QUICK_SEARCH_MS = 150;

let sessionCount = 0;

export function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [screen, setScreen] = useState<Screen>('home');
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

  const cards = useCards(s, settings, changeSettings, () => {
    remember('cards');
    setScreen('cards');
  });

  const colors = useColors(settings, changeSettings);
  const equations = useEquations(settings);
  const geometry = useGeometry(settings);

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
    ...(cards.unfinished ? (['cards'] as const) : []),
  ]);
  const lastSudoku = unfinishedSudokus.find((game) => `sudoku-${game.level}` === resumeKey);
  const unfinished: UnfinishedGame | null = lastSudoku
    ? { game: 'sudoku', level: lastSudoku.level, elapsedMs: lastSudoku.elapsedMs }
    : cards.unfinished && { game: 'cards', level: cards.unfinished.level };

  const resumeLast = () => {
    if (lastSudoku) {
      // «Новая игра» после решения и «‹» — того же уровня.
      changeSettings({ sudokuLevel: lastSudoku.level });
      openSudoku(lastSudoku);
    } else {
      cards.resume();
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
        hintsOn={settings.sudokuHints}
        checkOn={settings.sudokuCheck}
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
        settings={settings}
        stats={sudokuStats}
        games={sudokuGames}
        onSettingsChange={changeSettings}
        onStart={() => {
          if (!savedSudoku || window.confirm(s.newGameConfirm)) startSudoku();
        }}
        onResume={() => savedSudoku && openSudoku(savedSudoku)}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'cards' && cards.session) {
    const { id, kind, level } = cards.session;
    return (
      <CardsScreen
        key={id}
        session={cards.session}
        s={s}
        lang={settings.lang}
        soundOn={settings.sound}
        best={cards.sessionBest}
        next={levelDetails(s, kind, level + 1, settings.moveLimit)}
        onGameChange={cards.change}
        onWin={cards.win}
        onRestart={cards.restart}
        onNext={cards.next}
        onBack={() => setScreen('cards-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'cards-mode') {
    return (
      <CardsModeScreen
        s={s}
        settings={settings}
        levels={cards.levels}
        results={cards.levelResults}
        resumable={cards.resumable}
        onSettingsChange={changeSettings}
        onLevelChange={cards.selectLevel}
        onPlay={cards.play}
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
        onResult={colors.finish}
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
        results={colors.results}
        onSettingsChange={changeSettings}
        onStart={() => setScreen('colors')}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'equations') {
    return (
      <EquationsScreen
        s={s}
        soundOn={settings.sound}
        options={settings}
        timed={settings.equationTimer}
        onSolved={equations.solved}
        onBack={() => setScreen('equations-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'equations-mode') {
    return (
      <EquationsModeScreen
        s={s}
        settings={settings}
        summary={equations.summary}
        onSettingsChange={changeSettings}
        onStart={() => setScreen('equations')}
        onBack={() => setScreen('home')}
      />
    );
  }

  if (screen === 'geometry') {
    return (
      <GeometryScreen
        s={s}
        soundOn={settings.sound}
        options={settings}
        timed={settings.geometryTimer}
        onSolved={geometry.solved}
        onBack={() => setScreen('geometry-mode')}
        onMenu={() => setScreen('home')}
      />
    );
  }

  if (screen === 'geometry-mode') {
    return (
      <GeometryModeScreen
        s={s}
        settings={settings}
        summary={geometry.summary}
        onSettingsChange={changeSettings}
        onStart={() => setScreen('geometry')}
        onBack={() => setScreen('home')}
      />
    );
  }

  return (
    <HomeScreen
      s={s}
      settings={settings}
      progress={cards.progress}
      sudokuBest={sudokuStats[sudokuLevel].bestSeconds}
      unfinished={unfinished}
      onResume={resumeLast}
      onOpenSettings={() => setScreen('settings')}
      onOpenSudoku={() => setScreen('sudoku-mode')}
      onOpenCards={() => setScreen('cards-mode')}
      onOpenColors={() => setScreen('colors-mode')}
      onOpenEquations={() => setScreen('equations-mode')}
      onOpenGeometry={() => setScreen('geometry-mode')}
    />
  );
}

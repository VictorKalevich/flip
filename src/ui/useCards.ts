import { useCallback, useEffect, useState } from 'react';
import { type CardsField, type FieldOptions, canResume, isUnfinished, newField } from '../domain/cardsField';
import { type MatchKind, moveLimitForLevel } from '../domain/levels';
import type { MemoryGame } from '../domain/memoryGame';
import { type Progress, completeLevel, selectLevel } from '../domain/progress';
import { addToBook, resultsOf } from '../domain/results';
import type { Settings } from '../domain/settings';
import type { Strings } from '../i18n/i18n';
import {
  loadCardsField,
  loadCardsResults,
  loadProgress,
  saveCardsField,
  saveCardsResults,
  saveProgress,
} from '../storage/local';
import { rng } from './random';
import type { CardsSession } from './screens/CardsScreen';

let sessionCount = 0;

const sessionOf = (field: CardsField | null): CardsSession | null => field && { id: ++sessionCount, ...field };
const resultsKey = (kind: MatchKind, level: number) => `${kind}-${level}`;

/** «Карточки»: уровни, поле и результаты — вместе с их сохранением (фича 012). */
export function useCards(s: Strings, settings: Settings, changeSettings: (patch: Partial<Settings>) => void, onOpen: () => void) {
  const [progress, setProgress] = useState(loadProgress);
  const [results, setResults] = useState(loadCardsResults);
  const [session, setSession] = useState(() => sessionOf(loadCardsField()));

  const unfinished = session && isUnfinished(session) ? session : null;
  useEffect(() => saveCardsField(unfinished), [unfinished]);

  const { matchKind, cardSet, moveLimit } = settings;
  const levels = progress[matchKind];
  const options: FieldOptions = { kind: matchKind, level: levels.current, cardSet, moveLimit };
  const resumable = canResume(session, options);

  const changeProgress = (next: Progress) => {
    setProgress(next);
    saveProgress(next);
  };

  const deal = (field: FieldOptions) => {
    setSession(sessionOf(newField(field, rng)));
    onOpen();
  };

  return {
    progress,
    levels,
    session,
    resumable,
    unfinished,
    levelResults: resultsOf(results, resultsKey(matchKind, levels.current)),
    sessionBest: session && resultsOf(results, resultsKey(session.kind, session.level)).best,

    selectLevel: (level: number) => changeProgress(selectLevel(progress, matchKind, level)),

    play: () => {
      if (resumable) onOpen();
      else if (!unfinished || window.confirm(s.newFieldConfirm)) deal(options);
    },

    restart: () => {
      if (!session || (unfinished && !window.confirm(s.restartConfirm))) return;
      deal({ kind: session.kind, level: session.level, cardSet: session.cardSet, moveLimit });
    },

    next: () => deal(options),

    /** С главного экрана: выбранным на экране режима становится то же, что и в поле. */
    resume: () => {
      if (!unfinished) return;
      const { kind, level, game } = unfinished;
      const limited = moveLimitForLevel(kind, level) !== null;
      changeSettings({
        matchKind: kind,
        cardSet: unfinished.cardSet,
        moveLimit: limited ? game.moveLimit !== null : moveLimit,
      });
      changeProgress(selectLevel(progress, kind, level));
      onOpen();
    },

    change: useCallback((game: MemoryGame) => setSession((prev) => prev && { ...prev, game }), []),

    win: (moves: number) => {
      if (!session) return;
      const { kind, level } = session;
      changeProgress(completeLevel(progress, kind, level));
      const next = addToBook(results, resultsKey(kind, level), moves, 'less');
      setResults(next);
      saveCardsResults(next);
    },
  };
}

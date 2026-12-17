import { useCallback, useState } from 'react';
import { type DailyStart, type DailyState, completeDay, dailyTask, localDate, streakOn } from '../domain/daily';
import { loadDaily, saveDaily } from '../storage/local';
import type { DailyTile } from './screens/HomeScreen';

/** Задание дня: начатое, выполненные дни — и их сохранение (фича 016). */
export function useDaily(onOpen: () => void) {
  const [state, setState] = useState(loadDaily);
  /** День открытого задания: после полуночи оно остаётся прежним. */
  const [openDay, setOpenDay] = useState<string | null>(null);
  const today = localDate(new Date());

  const change = useCallback((update: (state: DailyState) => DailyState) => {
    setState((previous) => {
      const next = update(previous);
      saveDaily(next);
      return next;
    });
  }, []);

  const { log, start } = state;
  const tile: DailyTile = {
    task: dailyTask(today),
    status: log.last === today ? 'done' : start?.day === today ? 'started' : 'new',
    streak: streakOn(log, today),
  };

  return {
    tile,
    openDay,
    start: start?.day === openDay ? start : null,
    streak: openDay === null ? 0 : streakOn(log, openDay),
    open: () => {
      setOpenDay(today);
      onOpen();
    },
    progress: useCallback((next: DailyStart | null) => change(({ log: kept }) => ({ log: kept, start: next })), [change]),
    complete: (): number => {
      const day = openDay ?? today;
      const done = completeDay(log, day);
      change(() => ({ log: done, start: null }));
      return streakOn(done, day);
    },
  };
}

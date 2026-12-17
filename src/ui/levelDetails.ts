import { type MatchKind, gridForLevel, moveLimitForLevel } from '../domain/levels';
import type { Strings } from '../i18n/i18n';

/** Чем отличается уровень «Карточек»: размер поля, а когда оно уже не растёт — лимит ходов. */
export function levelDetails(s: Strings, kind: MatchKind, level: number, moveLimit: boolean): string {
  const limit = moveLimit ? moveLimitForLevel(kind, level) : null;
  if (limit !== null) return s.movesAtMost(limit);
  const { short, long } = gridForLevel(kind, level);
  return s.cardsCount(short * long);
}

import { describe, expect, it } from 'vitest';
import { gameToResume, parseRecentGames, rememberGame } from './recentGames';

describe('rememberGame', () => {
  it('последняя открытая — первая, без повторов', () => {
    expect(rememberGame([], 'cards')).toEqual(['cards']);
    expect(rememberGame(['cards', 'sudoku-hard'], 'sudoku-hard')).toEqual(['sudoku-hard', 'cards']);
  });

  it('та же игра подряд — тот же список', () => {
    const recent = ['cards', 'sudoku-hard'] as const;
    expect(rememberGame(recent, 'cards')).toBe(recent);
  });
});

describe('gameToResume (011 FR-005)', () => {
  it('последняя из незаконченных', () => {
    expect(gameToResume(['cards', 'sudoku-medium', 'sudoku-hard'], ['sudoku-hard', 'sudoku-medium'])).toBe('sudoku-medium');
  });

  it('незаконченная из прежней версии, которой нет в списке', () => {
    expect(gameToResume([], ['sudoku-easy', 'sudoku-hard'])).toBe('sudoku-easy');
    expect(gameToResume(['cards'], ['sudoku-hard'])).toBe('sudoku-hard');
  });

  it('незаконченных нет', () => {
    expect(gameToResume(['cards'], [])).toBeNull();
  });
});

describe('parseRecentGames', () => {
  it('неизвестные коды и повторы отбрасываются', () => {
    expect(parseRecentGames('["sudoku-hard","chess","cards",5,"cards","sudoku-nightmare"]')).toEqual(['sudoku-hard', 'cards']);
  });

  it.each([null, '', 'garbage', '{}', 'null', '42'])('неверные данные %j — пусто', (raw) => {
    expect(parseRecentGames(raw)).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { clock } from './clock';

describe('clock', () => {
  it.each([
    [0, '0:00'],
    [9, '0:09'],
    [75, '1:15'],
    [600, '10:00'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [3723, '1:02:03'],
    [36_000, '10:00:00'],
  ])('%i с → %s', (seconds, text) => {
    expect(clock(seconds)).toBe(text);
  });
});

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../../audio/sound';
import {
  type ColorId,
  type ColorRound,
  type RoundOptions,
  check,
  finishMemorize,
  isUsed,
  newRound,
  phaseMs,
  placeColor,
  repeatRound,
  scoreRound,
  tapSlot,
  target,
  tick,
  timeLeft,
  verdict,
} from '../../domain/colorMemory';
import type { Strings } from '../../i18n/i18n';
import { clock } from '../clock';
import { Balloons } from '../components/Balloons';
import { ColorsResultHead, type RoundOutcome } from '../components/ColorsResultHead';
import { Check, ChevronLeft, Cross } from '../components/Icons';
import { TopBar } from '../components/TopBar';
import { rng } from '../random';

interface ColorsScreenProps {
  s: Strings;
  soundOn: boolean;
  options: RoundOptions;
  /** Раунд закончен; повтор той же полоски сюда не попадает (013 FR-006). */
  onResult: (correct: number) => RoundOutcome;
  /** «‹» — на экран режима, раунд прекращается; «В меню» в результате — на главный (фича 004). */
  onBack: () => void;
  onMenu: () => void;
  /** Раунд один, как в задании дня: ни «Ещё раз», ни повтора. */
  once?: boolean;
  /** Начальный раунд — задание дня; иначе новый. Время — для тестов отрисовки. */
  initialRound?: ColorRound;
  initialNow?: number;
}

const TICK_MS = 250;
/** Больше ячеек в одном столбце не помещается по 44 pt (design.md «Полоска цветов»). */
const MAX_COLUMN = 10;

/** Режим «Цвета» (design.md «Режим „Цвета“»). Правила и фазы — src/domain/colorMemory.ts. */
export function ColorsScreen({
  s,
  soundOn,
  options,
  onResult,
  onBack,
  onMenu,
  once = false,
  initialRound,
  initialNow,
}: ColorsScreenProps) {
  const [round, setRound] = useState(() => initialRound ?? newRound(rng, Date.now(), options));
  const [now, setNow] = useState(() => initialNow ?? Date.now());
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const [announce, setAnnounce] = useState({ text: '', n: 0 });
  const say = useCallback((text: string) => setAnnounce((a) => ({ text, n: a.n + 1 })), []);

  // Отсчёт по часам: тик 4 раза в секунду и сразу при возвращении в приложение (FR-011).
  useEffect(() => {
    const update = () => setNow(Date.now());
    const id = setInterval(update, TICK_MS);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => setRound((r) => tick(r, now)), [now]);

  const { marks, correct } = scoreRound(round);
  const total = round.sample.length;
  const wide = total > MAX_COLUMN;
  const rows = (n: number) => ({ '--rows': n }) as CSSProperties;
  const phaseRef = useRef<ColorRound['phase'] | null>(null);
  useEffect(() => {
    if (phaseRef.current === round.phase) return;
    phaseRef.current = round.phase;
    if (round.phase === 'memorize') say(s.announceMemorize);
    if (round.phase === 'recall') say(round.reverse ? s.announceRecallReversed : s.announceRecall);
    if (round.phase === 'result') {
      const v = verdict(correct, total);
      say(`${s.score(correct, total)}. ${s.verdicts[v]}`);
      if (soundOn) playSound(v === 'perfect' ? 'win' : v === 'try' ? 'miss' : 'match');
      if (!round.practice) setOutcome(onResult(correct));
    }
  }, [round.phase, round.reverse, round.practice, correct, total, s, soundOn, say, onResult]);

  const swatch = (color: ColorId) =>
    ({ '--swatch': `var(--swatch-${round.uniqueColors ? 'unique-' : ''}${color})` }) as CSSProperties;

  const recall = round.phase === 'recall';
  const place = (color: ColorId) => {
    if (!recall || round.active === null || isUsed(round, color)) return;
    setRound((r) => placeColor(r, color));
    if (soundOn) playSound('flip');
  };
  const start = (begin: (now: number) => ColorRound) => {
    const t = Date.now();
    setRound(begin(t));
    setNow(t);
    setOutcome(null);
  };
  const ready = () => {
    const t = Date.now();
    setRound((r) => finishMemorize(r, t));
    setNow(t);
  };

  const left = timeLeft(round, now);
  const duration = phaseMs(round);
  const task = { memorize: s.colorsMemorize, recall: round.reverse ? s.colorsRecallReversed : s.colorsRecall, result: s.colorsResult };
  const timed = round.phase !== 'result' && left !== null;
  const subtitle = timed ? s.withTime(task[round.phase], clock(Math.ceil(left / 1000))) : task[round.phase];
  const expected = target(round);

  return (
    <main className="screen screen--game">
      <TopBar
        title={s.colorsTitle}
        subtitle={subtitle}
        left={
          <button type="button" className="icon-btn" aria-label={s.back} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      {round.phase !== 'result' && (
        <div className={timed ? 'timer' : 'timer timer--hidden'} aria-hidden>
          <div className="timer__fill" style={{ '--progress': timed && duration ? left / duration : 0 } as CSSProperties} />
        </div>
      )}

      {round.phase === 'result' ? (
        <div className="color-body color-body--result">
          <ColorsResultHead correct={correct} total={total} practice={round.practice} outcome={outcome} s={s} />
          <div className="slot slot--result" aria-hidden>
            <span />
            <span className="result-legend">{s.yourAnswer}</span>
            <span />
            <span className="result-legend">{round.reverse ? s.sampleReversed : s.sampleColumn}</span>
          </div>
          <ol className="strip strip--result" style={rows(total)}>
            {expected.map((color, i) => {
              const mine = round.answer[i] ?? null;
              const ok = marks[i] === true;
              return (
                <li key={i} className="slot slot--result">
                  <span className="sr-only">
                    {s.resultRow(i + 1, mine ? s.colorNames[mine] : s.empty, s.colorNames[color], ok)}
                  </span>
                  <span className="slot__n" aria-hidden>
                    {i + 1}
                  </span>
                  <span
                    className={mine ? 'slot__color' : 'slot__color tray'}
                    style={mine ? swatch(mine) : undefined}
                    aria-hidden
                  />
                  {ok ? <Check className="icon mark--ok" /> : <Cross className="icon mark--bad" />}
                  <span className="slot__color" style={swatch(color)} aria-hidden />
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <div className={wide ? 'color-body color-body--wide' : 'color-body'}>
          <div className="strip" role="group" aria-label={s.colorsTitle} style={rows(wide ? total / 2 : total)}>
            {round.phase === 'memorize'
              ? round.sample.map((color, i) => (
                  <div key={i} className="slot">
                    <span className="slot__n" aria-hidden>
                      {i + 1}
                    </span>
                    <span className="slot__color" style={swatch(color)} role="img" aria-label={`${i + 1}: ${s.colorNames[color]}`} />
                  </div>
                ))
              : round.answer.map((color, i) => (
                  <button
                    key={i}
                    type="button"
                    className="slot"
                    aria-pressed={round.active === i}
                    aria-label={color ? s.slotFilled(i + 1, s.colorNames[color]) : s.slotEmpty(i + 1)}
                    onClick={() => setRound((r) => tapSlot(r, i))}
                  >
                    <span className="slot__n" aria-hidden>
                      {i + 1}
                    </span>
                    <span
                      className={color ? 'slot__color' : 'slot__color tray'}
                      style={color ? swatch(color) : undefined}
                    />
                  </button>
                ))}
          </div>
          <div className={recall ? 'palette tray' : 'palette tray palette--inactive'}>
            {round.palette.map((color) => {
              const used = isUsed(round, color);
              return (
                <button
                  key={color}
                  type="button"
                  className="swatch-btn"
                  style={used ? undefined : swatch(color)}
                  data-used={used}
                  disabled={!recall}
                  aria-disabled={used}
                  aria-label={used ? s.colorUsed(s.colorNames[color]) : s.colorNames[color]}
                  onClick={() => place(color)}
                />
              );
            })}
          </div>
        </div>
      )}

      {round.phase === 'result' && correct < total && !once && (
        <button type="button" className="btn btn--ghost" onClick={() => start((t) => repeatRound(round, t))}>
          {s.repeatStrip}
        </button>
      )}
      <div className="color-actions">
        {round.phase === 'memorize' && (
          <button key="ready" type="button" className="btn btn--primary" onClick={ready}>
            {s.done}
          </button>
        )}
        {recall && (
          <button
            key="check"
            type="button"
            className="btn btn--primary"
            disabled={round.answer.every((color) => color === null)}
            onClick={() => setRound((r) => check(r))}
          >
            {s.check}
          </button>
        )}
        {round.phase === 'result' && (
          <>
            <button type="button" className={once ? 'btn btn--primary' : 'btn'} onClick={onMenu}>
              {s.toMenu}
            </button>
            {!once && (
              <button type="button" className="btn btn--primary" onClick={() => start((t) => newRound(rng, t, options))}>
                {s.playAgain}
              </button>
            )}
          </>
        )}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announce.text}
        {announce.n % 2 ? ' ' : ''}
      </p>
      {round.phase === 'result' && correct === total && (
        <div className="balloons-layer">
          <Balloons />
        </div>
      )}
    </main>
  );
}

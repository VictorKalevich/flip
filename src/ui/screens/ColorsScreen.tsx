import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../../audio/sound';
import {
  type ColorId,
  type ColorRound,
  RECALL_MS,
  type RoundOptions,
  check,
  newRound,
  placeColor,
  scoreRound,
  tapSlot,
  tick,
  timeLeft,
  verdict,
} from '../../domain/colorMemory';
import type { Strings } from '../../i18n/i18n';
import { Balloons } from '../components/Balloons';
import { Check, ChevronLeft, Cross } from '../components/Icons';
import { TopBar } from '../components/TopBar';
import { rng } from '../random';

interface ColorsScreenProps {
  s: Strings;
  soundOn: boolean;
  options: RoundOptions;
  /** «‹» — на экран режима, раунд прекращается; «В меню» в результате — на главный (фича 004). */
  onBack: () => void;
  onMenu: () => void;
  /** Начальный раунд и время — для тестов отрисовки; в приложении — новый раунд «сейчас». */
  initialRound?: ColorRound;
  initialNow?: number;
}

const TICK_MS = 250;
/** Больше ячеек в одном столбце не помещается по 44 pt (design.md «Полоска цветов»). */
const MAX_COLUMN = 10;

function clock(ms: number): string {
  const secs = Math.ceil(ms / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

/** Режим «Цвета» (design.md «Режим „Цвета“»). Правила и фазы — src/domain/colorMemory.ts. */
export function ColorsScreen({ s, soundOn, options, onBack, onMenu, initialRound, initialNow }: ColorsScreenProps) {
  const [round, setRound] = useState(() => initialRound ?? newRound(rng, Date.now(), options));
  const [now, setNow] = useState(() => initialNow ?? Date.now());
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
    if (round.phase === 'recall') say(s.announceRecall);
    if (round.phase === 'result') {
      const v = verdict(correct, total);
      say(`${s.score(correct, total)}. ${s.verdicts[v]}`);
      if (soundOn) playSound(v === 'perfect' ? 'win' : v === 'try' ? 'miss' : 'match');
    }
  }, [round.phase, correct, total, s, soundOn, say]);

  const swatch = (color: ColorId) =>
    ({ '--swatch': `var(--swatch-${round.uniqueColors ? 'unique-' : ''}${color})` }) as CSSProperties;

  const recall = round.phase === 'recall';
  const place = (color: ColorId) => {
    if (!recall || round.active === null || round.answer.includes(color)) return;
    setRound((r) => placeColor(r, color));
    if (soundOn) playSound('flip');
  };
  const again = () => {
    const t = Date.now();
    setRound(newRound(rng, t, options));
    setNow(t);
  };

  const left = timeLeft(round, now);
  const duration = round.phase === 'memorize' ? round.memorizeMs : RECALL_MS;
  const subtitle =
    round.phase === 'memorize'
      ? s.colorsMemorize(clock(left))
      : recall
        ? s.colorsRecall(clock(left))
        : s.colorsResult;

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
      <div className={round.phase === 'result' ? 'timer timer--hidden' : 'timer'} aria-hidden>
        <div className="timer__fill" style={{ '--progress': left / duration } as CSSProperties} />
      </div>

      {round.phase === 'result' ? (
        <div className="color-body color-body--result">
          <div className="result-head">
            <p className="result-head__score">{s.score(correct, total)}</p>
            <p className="result-head__verdict">{s.verdicts[verdict(correct, total)]}</p>
          </div>
          <div className="slot slot--result" aria-hidden>
            <span />
            <span className="result-legend">{s.yourAnswer}</span>
            <span />
            <span className="result-legend">{s.sampleColumn}</span>
          </div>
          <ol className="strip strip--result" style={rows(total)}>
            {round.sample.map((color, i) => {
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
              const used = round.answer.includes(color);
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

      <div className={round.phase === 'memorize' ? 'color-actions color-actions--hidden' : 'color-actions'}>
        {round.phase === 'result' ? (
          <>
            <button type="button" className="btn" onClick={onMenu}>
              {s.toMenu}
            </button>
            <button type="button" className="btn btn--primary" onClick={again}>
              {s.playAgain}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            disabled={!recall}
            onClick={() => setRound((r) => check(r))}
          >
            {s.check}
          </button>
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

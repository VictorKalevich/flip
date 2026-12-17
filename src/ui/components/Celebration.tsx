import { Fragment, useEffect, useRef } from 'react';
import type { Strings } from '../../i18n/i18n';
import { Balloons } from './Balloons';
import { Trophy } from './Icons';

interface CelebrationProps {
  title: string;
  /** Текст под заголовком, построчно. */
  lines: readonly string[];
  actionLabel: string;
  balloons: boolean;
  trophy?: boolean;
  s: Strings;
  onAction: () => void;
  /** Вторая кнопка — «В меню»; нет, если туда ведёт главная. */
  onMenu?: () => void;
}

/** Окно в конце игры, с шариками или без (design.md «Поздравление»). */
export function Celebration({ title, lines, actionLabel, balloons, trophy = true, s, onAction, onMenu }: CelebrationProps) {
  const actionRef = useRef<HTMLButtonElement>(null);
  useEffect(() => actionRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="celebration">
      {balloons && <Balloons />}
      <div className="panel celebration__card" role="dialog" aria-modal="true" aria-labelledby="celebration-title">
        {trophy && <Trophy className="celebration__trophy" />}
        <h2 className="celebration__title" id="celebration-title">
          {title}
        </h2>
        <p className="celebration__text">
          {lines.map((line, i) => (
            <Fragment key={line}>
              {i > 0 && <br />}
              {line}
            </Fragment>
          ))}
        </p>
        <div className="celebration__actions">
          <button type="button" className="btn btn--primary" ref={actionRef} onClick={onAction}>
            {actionLabel}
          </button>
          {onMenu && (
            <button type="button" className="btn" onClick={onMenu}>
              {s.toMenu}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

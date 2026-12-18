import { Fragment, type ReactNode } from 'react';
import type { Token } from '../../domain/mathExpr';
import type { Strings } from '../../i18n/i18n';
import { spokenMath } from '../../i18n/spokenMath';

interface MathViewProps {
  tokens: readonly Token[];
  s: Strings;
  /** Переносить строки там, где пробелы обычные (запись — через неразрывные). */
  wrap?: boolean;
  /** Для VoiceOver, если отличается от показанного. */
  spoken?: readonly Token[];
}

/** Знак корня тянется на высоту выражения; толщина линии — как у черты над ним (app.css `.math__root`). */
function RootSign() {
  return (
    <svg className="math__sign" viewBox="0 0 10 20" preserveAspectRatio="none" fill="none" stroke="currentColor">
      <path d="M0.5 12.5L3 11l3 8L10 0.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function draw(tokens: readonly Token[]): ReactNode {
  return tokens.map((t, i) => {
    if (typeof t === 'string') return t;
    if ('root' in t) {
      return (
        <span key={i} className="math__root">
          {t.root === 3 && <span className="math__degree">3</span>}
          <RootSign />
          <span className="math__radicand">{draw(t.body)}</span>
        </span>
      );
    }
    if ('abs' in t) return <Fragment key={i}>|{draw(t.abs)}|</Fragment>;
    if ('sup' in t) {
      return (
        <sup key={i} className="math__sup">
          {draw(t.sup)}
        </sup>
      );
    }
    return (
      <Fragment key={i}>
        {'log' in t && 'log'}
        <sub className="math__sub">{draw('log' in t ? t.log : t.sub)}</sub>
      </Fragment>
    );
  });
}

/** Запись формулы (design.md «Запись формулы»): на экране — индексы и корень, для VoiceOver — слова. */
export function MathView({ tokens, s, wrap = false, spoken = tokens }: MathViewProps) {
  return (
    <>
      <span className={wrap ? 'math math--wrap' : 'math'} aria-hidden>
        {draw(tokens)}
      </span>
      <span className="sr-only">{spokenMath(spoken, s)}</span>
    </>
  );
}

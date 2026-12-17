import type { ReactNode } from 'react';
import type { Strings } from '../../i18n/i18n';
import { ChevronLeft } from './Icons';
import { TopBar } from './TopBar';

interface ModeScreenProps {
  s: Strings;
  title: string;
  icon: ReactNode;
  text?: string;
  badge?: string;
  /** Строки панели «Настройки режима». */
  settings: ReactNode;
  /** Дополнительные действия под панелью. */
  extra?: ReactNode;
  /** Ещё одна секция под настройками. */
  more?: ReactNode;
  actionLabel: string;
  /** Что нужно сделать перед запуском: подсказка над кнопкой, кнопка недоступна. */
  blocked?: string;
  onAction: () => void;
  /** Вторая кнопка под главной. */
  second?: { label: string; onAction: () => void };
  onBack: () => void;
}

/** Экран режима: описание, настройки режима и запуск (design.md «Экран режима», фича 004). */
export function ModeScreen({
  s,
  title,
  icon,
  text,
  badge,
  settings,
  extra,
  more,
  actionLabel,
  blocked,
  onAction,
  second,
  onBack,
}: ModeScreenProps) {
  return (
    <main className="screen screen--mode">
      <TopBar
        title={title}
        left={
          <button type="button" className="icon-btn" aria-label={s.toMenu} onClick={onBack}>
            <ChevronLeft />
          </button>
        }
      />
      <div className="mode-hero">
        <span className="mode-hero__icon">{icon}</span>
        {text && <p className="mode-hero__text">{text}</p>}
        {badge && <span className="badge">{badge}</span>}
      </div>
      <section className="section" aria-labelledby="mode-settings-title">
        <h2 className="section-title" id="mode-settings-title">
          {s.modeSettings}
        </h2>
        <div className="panel settings">{settings}</div>
        {extra}
      </section>
      {more}
      <div className="mode-actions">
        <p className="mode-hint" role="status">
          {blocked}
        </p>
        <button type="button" className="btn btn--primary" disabled={!!blocked} onClick={onAction}>
          {actionLabel}
        </button>
        {second && (
          <button type="button" className="btn" onClick={second.onAction}>
            {second.label}
          </button>
        )}
      </div>
    </main>
  );
}

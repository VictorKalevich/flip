import type { CardSetId } from '../../domain/cardSets';
import { gridForLevel } from '../../domain/levels';
import type { Progress } from '../../domain/progress';
import type { Strings } from '../../i18n/i18n';
import { SetPicker } from '../components/Controls';
import { CardsIcon } from '../components/Icons';
import { ModeScreen } from '../components/ModeScreen';

interface CardsModeScreenProps {
  s: Strings;
  cardSet: CardSetId;
  progress: Progress;
  /** Начатое поле можно продолжить — кнопка «Продолжить». */
  resumable: boolean;
  onCardSetChange: (id: CardSetId) => void;
  onResetProgress: () => void;
  onPlay: () => void;
  onBack: () => void;
}

/** Экран режима «Карточки»: набор картинок, уровень, запуск (design.md «Экран режима»). */
export function CardsModeScreen({
  s,
  cardSet,
  progress,
  resumable,
  onCardSetChange,
  onResetProgress,
  onPlay,
  onBack,
}: CardsModeScreenProps) {
  const grid = gridForLevel(progress.level);
  return (
    <ModeScreen
      s={s}
      title={s.modeCards}
      icon={<CardsIcon />}
      text={s.cardsModeText}
      badge={s.levelBadge(progress.level, grid.short * grid.long)}
      settings={
        <div className="row row--stack">
          <span className="row__label" id="pictures-label">
            {s.pictures}
          </span>
          <SetPicker labelledBy="pictures-label" value={cardSet} s={s} onChange={onCardSetChange} />
        </div>
      }
      extra={
        progress.level > 1 && (
          <button type="button" className="btn btn--ghost" onClick={onResetProgress}>
            {s.resetProgress}
          </button>
        )
      }
      actionLabel={resumable ? s.resume : s.play}
      onAction={onPlay}
      onBack={onBack}
    />
  );
}

import type { ReactNode } from 'react';
import { ChevronRight } from './Icons';

interface ModeTileProps {
  icon: ReactNode;
  title: string;
  text: string;
  badge?: string;
  onClick: () => void;
}

/** Плитка режима игры на главном экране (design.md «Плитка режима»). */
export function ModeTile({ icon, title, text, badge, onClick }: ModeTileProps) {
  return (
    <button type="button" className="panel mode-tile" onClick={onClick}>
      <span className="mode-tile__icon">{icon}</span>
      <span className="mode-tile__body">
        <span className="mode-tile__title">{title}</span>
        <span className="mode-tile__text">{text}</span>
        {badge && <span className="badge">{badge}</span>}
      </span>
      <ChevronRight className="icon mode-tile__chevron" />
    </button>
  );
}

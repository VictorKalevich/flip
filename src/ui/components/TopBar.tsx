import type { ReactNode } from 'react';

interface TopBarProps {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
}

/** Шапка экрана: кнопка-значок — заголовок с подписью — кнопка-значок (design.md «Шапка»). */
export function TopBar({ title, subtitle, left, right }: TopBarProps) {
  return (
    <header className="topbar">
      <div>{left}</div>
      <div className="topbar__center">
        <h1 className="topbar__title">{title}</h1>
        {subtitle && <p className="topbar__subtitle">{subtitle}</p>}
      </div>
      <div>{right}</div>
    </header>
  );
}

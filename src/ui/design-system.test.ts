import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Конституция IV: стили собираются только из токенов дизайн-системы (docs/design/design.md).
// Отступы, радиусы и размеры текста — только `var(--space-*)` и раскладочные токены, `var(--radius-*)`,
// `var(--text-*)`; цвета — только токены темы.

const files = ['theme.css', 'app.css'].map((f) => ({ name: f, css: readFileSync(join(__dirname, f), 'utf8') }));

/** Объявления `свойство: значение` вне определений токенов `--*`, без комментариев. */
function declarations(css: string): Array<{ prop: string; value: string }> {
  const body = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: Array<{ prop: string; value: string }> = [];
  for (const m of body.matchAll(/(^|[;{\s])([a-z-]+)\s*:\s*([^;{}]+);/g)) {
    const prop = m[2]!;
    if (prop.startsWith('--')) continue;
    out.push({ prop, value: m[3]!.trim() });
  }
  return out;
}

const SPACING = /^(padding|margin|gap|row-gap|column-gap|inset)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/;

describe.each(files)('$name', ({ css }) => {
  const decls = declarations(css);

  it('отступы — только из токенов', () => {
    const bad = decls.filter((d) => SPACING.test(d.prop) && /\d*\.?\d+px/.test(d.value));
    expect(bad).toEqual([]);
  });

  it('радиусы — только --radius-*', () => {
    const bad = decls.filter(
      (d) => d.prop === 'border-radius' && !/^(0|var\(--radius-[\w-]+\)(\s+(var\(--radius-[\w-]+\)|0))*)$/.test(d.value),
    );
    expect(bad).toEqual([]);
  });

  it('размеры текста — только --text-*', () => {
    const bad = decls.filter((d) => d.prop === 'font-size' && !/^var\(--text-[\w-]+\)$/.test(d.value));
    expect(bad).toEqual([]);
  });

  it('цвета — только токены темы', () => {
    const colorProps =
      /^(color|background|background-color|background-image|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|fill|stroke|box-shadow)$/;
    const bad = decls.filter((d) => colorProps.test(d.prop) && /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(d.value));
    expect(bad).toEqual([]);
  });
});

describe('спокойное несовпадение (фича 003)', () => {
  const app = files[1]!.css.replace(/\/\*[\s\S]*?\*\//g, '');

  it('у несовпавшей пары нет анимации движения — только рамка', () => {
    const missRules = [...app.matchAll(/([^{}]*\.mcard--miss[^{}]*)\{([^}]*)\}/g)].map((m) => m[2]!);
    expect(missRules.length).toBeGreaterThan(0);
    for (const body of missRules) expect(body).not.toMatch(/animation\s*:\s*(?!none)/);
    expect(app).not.toMatch(/@keyframes\s+mcard-shake/);
  });
});

describe('картинка карточки (фича 006)', () => {
  const app = files[1]!.css.replace(/\/\*[\s\S]*?\*\//g, '');

  it('почти во всю ширину: эмодзи Apple — 1 em, на других системах шире', () => {
    const sizes = [...app.matchAll(/--text-card:\s*calc\(var\(--card-w\) \* ([\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(sizes).toEqual([0.74, 0.86, 0.5]);
    expect(app).toMatch(/@supports \(-webkit-touch-callout: none\) \{\s*\.board \{\s*--text-card: calc\(var\(--card-w\) \* 0\.86\);/);
  });

  it('буквы и числа мельче: помещаются две цифры (фича 012)', () => {
    expect(app).toMatch(/\.board--text \{\s*--text-card: calc\(var\(--card-w\) \* 0\.5\);/);
  });
});

describe('плашки поверх карточки уравнения (фичи 007, 008)', () => {
  const app = files[1]!.css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (selector: string) => app.split(`\n${selector} {`)[1]?.split('}')[0] ?? '';

  it('не занимает места — появление ничего не сдвигает', () => {
    expect(rule('.equation-card')).toMatch(/position: relative;/);
    expect(rule('.equation-card .badge--action')).toMatch(/position: absolute;/);
  });

  it('«Предыдущая задача» — слева, «Скрыть ответ» — справа', () => {
    expect(rule('.equation-card__previous')).toMatch(/left: var\(--space-s\);/);
    expect(rule('.equation-card__hide')).toMatch(/right: var\(--space-s\);/);
  });

  it('на узкой карточке (экран 320) плашки компактнее, чтобы не налезать друг на друга (008 SC-003)', () => {
    expect(app).toMatch(
      /@container \(max-width: 300px\) \{\s*\.equation-card \.badge--action \{\s*padding: 0 var\(--space-xs\);\s*font-size: var\(--text-xs\);/,
    );
  });

  it('зона нажатия — до 44 pt, хотя бейдж 28', () => {
    expect(rule('.badge--action::after')).toMatch(/inset: calc\(\(var\(--badge-h\) - var\(--tap-min\)\) \/ 2\) 0;/);
  });
});

describe('прокрутка и поле судоку (фича 009)', () => {
  const app = files[1]!.css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rule = (selector: string) => app.split(`\n${selector} {`)[1]?.split('}')[0] ?? '';

  it('экран растёт с содержимым, страница прокручивается: список игр может быть любой длины (FR-014)', () => {
    expect(rule('.screen')).toMatch(/min-height: 100dvh;/);
    for (const selector of ['.screen', 'html,\nbody', 'body', '.section', '.section--games']) {
      expect(rule(selector), selector).not.toMatch(/overflow(-y)?:|(^|\s)(max-)?height:|touch-action: none|position: fixed/);
    }
  });

  it('клетка — целое число пикселей, не больше 60, поле помещается по ширине и высоте', () => {
    expect(rule('.sudoku-area')).toMatch(/container-type: size;/);
    expect(rule('.sudoku')).toMatch(/--cell: min\(60px, round\(down, \(min\(100cqw, 100cqh\) - 4px\) \/ 9, 1px\)\);/);
  });

  it('ошибка видна не только цветом', () => {
    expect(rule(".sudoku__cell[data-error='true']")).toMatch(/text-decoration: underline/);
  });

  it('клавиши и действия — не ниже 44 pt', () => {
    expect(rule('.key')).toMatch(/min-height: var\(--control-h\);/);
    expect(rule('.tool')).toMatch(/min-height: var\(--row-h\);/);
    // Равная ширина: смена подписи «Заполнить» — «Убрать» не сдвигает соседей.
    expect(rule('.tool')).toMatch(/flex: 1 1 0;/);
  });
});

describe('шкалы токенов', () => {
  const theme = files[0]!.css;
  const root = theme.slice(theme.indexOf(':root'), theme.indexOf(":root[data-theme='dark']"));

  it.each([
    ['--space-3xs', '2px'],
    ['--space-2xs', '4px'],
    ['--space-xs', '8px'],
    ['--space-s', '12px'],
    ['--space-m', '16px'],
    ['--space-l', '20px'],
    ['--space-xl', '24px'],
    ['--space-2xl', '32px'],
    ['--space-3xl', '48px'],
    ['--text-xs', '12px'],
    ['--text-s', '13px'],
    ['--text-m', '15px'],
    ['--text-l', '17px'],
    ['--text-xl', '22px'],
    ['--text-2xl', '28px'],
    ['--text-3xl', '34px'],
    ['--radius-s', '8px'],
    ['--radius-m', '12px'],
    ['--radius-l', '16px'],
    ['--radius-xl', '22px'],
    ['--radius-pill', '999px'],
    ['--radius-round', '50%'],
    ['--tap-min', '44px'],
    ['--control-h', '50px'],
    ['--row-h', '52px'],
    ['--topbar-h', '56px'],
    ['--switch-w', '51px'],
    ['--switch-h', '31px'],
    ['--badge-h', '28px'],
    ['--content-max', '560px'],
    ['--dur-tap', '120ms'],
    ['--dur-ui', '220ms'],
    ['--dur-flip', '420ms'],
  ])('%s: %s', (name, value) => {
    expect(root).toMatch(new RegExp(`${name}:\\s*${value};`));
  });
});

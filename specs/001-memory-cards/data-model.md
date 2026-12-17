# Data Model: Игра «Карточки» (MVP)

Все сущности — неизменяемые объекты домена (`src/domain`). Изменение = новая копия.

## Settings (настройки, хранятся)

| Поле | Тип | Правило |
|---|---|---|
| `lang` | `'ru' \| 'en'` | по умолчанию — `detectLang(navigator.language)`: `ru*` → `ru`, иначе `en` |
| `sound` | `boolean` | по умолчанию `true` |
| `cardSet` | `CardSetId` | один из `CARD_SETS`; по умолчанию `'animals'` |

Разбор (`parseSettings`): каждое поле проверяется отдельно; неверное поле → значение по умолчанию, остальные
сохраняются. Неразбираемый JSON или не объект → все умолчания.

## Progress (прогресс, хранится)

| Поле | Тип | Правило |
|---|---|---|
| `level` | целое ≥ 1 | номер следующего непройденного уровня; неверное значение → 1 |

`completeLevel(progress, completed)` → `level = max(progress.level, completed + 1)` (повторное прохождение
старого уровня не откатывает прогресс). Сброс — `{ level: 1 }`.

## Grid / Level (уровень)

| Поле | Тип | Правило |
|---|---|---|
| `short`, `long` | целые | `short ≤ long`, `short · long` чётно |

`LEVEL_GRIDS` = 4×4, 4×5, 4×6, 5×6, 6×6, 6×7, 6×8. `gridForLevel(n)` = `LEVEL_GRIDS[min(n, 7) − 1]` (n < 1 → 1).
Между соседними элементами растёт ровно одна сторона на 1. Число пар = `short · long / 2` (8 … 24).

## BoardLayout (раскладка, вычисляется)

| Поле | Правило |
|---|---|
| `cols`, `rows` | портрет (`width ≤ height`): `cols = short`, `rows = long`; альбом: наоборот |
| `gap` | карточек ≤ 20 → 12; ≤ 30 → 10; иначе 8 |
| `cardW` | наибольшее целое ≤ 120, при котором `cols·cardW + (cols−1)·gap ≤ W` и `rows·cardH + (rows−1)·gap ≤ H`; не меньше 0 |
| `cardH` | `floor(cardW · 1.25)` |

## CardSet (набор картинок, данные)

| Поле | Тип | Правило |
|---|---|---|
| `id` | `'animals' \| 'food' \| 'transport' \| 'nature' \| 'play'` | уникален |
| `images` | `string[]` | ≥ 24 разных эмодзи |
| `preview` | 3 эмодзи | из `images` |

Названия наборов — в словарях `src/i18n` (`set.<id>`).

## Card (карточка партии)

| Поле | Тип | Правило |
|---|---|---|
| `id` | целое | позиция при раздаче, уникален в партии (ключ React) |
| `face` | целое | индекс картинки в `CardSet.images`; ровно две карточки с одинаковым `face` |
| `state` | `'down' \| 'up' \| 'matched'` | см. переходы |

## MemoryGame (партия, только в памяти)

| Поле | Тип | Правило |
|---|---|---|
| `cards` | `Card[]` | длина `2 · totalPairs` |
| `open` | индексы карточек | открытые ненайденные карточки текущего хода, длина 0–2 |
| `moves` | целое ≥ 0 | +1 при открытии второй карточки хода |
| `pairsFound` | целое | 0 … `totalPairs` |
| `totalPairs` | целое | число пар поля |

Производные: `isWon` = `pairsFound === totalPairs`; `isMismatchPending` = `open.length === 2`.

### Переходы

```text
flip(i):
  open.length = 2 и i ∈ open                     → hideMismatch (пара закрыта, новая не открыта)
  выиграно, или cards[i].state ≠ down           → то же состояние (без изменений)
  open.length = 2 (несовпадение ждёт закрытия)  → сначала hideMismatch, затем как ниже
  open.length = 0  → cards[i] = up; open = [i]
  open.length = 1  → cards[i] = up; moves + 1;
                     совпали face → обе matched; open = []; pairsFound + 1
                     иначе        → open = [j, i]   (ждёт hideMismatch)
hideMismatch():
  open.length = 2 → обе down; open = []
  иначе           → то же состояние
```

Инварианты: открытых ненайденных карточек ≤ 2; `matched` = `2 · pairsFound`; `moves` ≥ `pairsFound`.

### Исход нажатия (для звука и объявления)

`flipOutcome(prev, next)`: `prev === next` → `none`; найдена пара → `win`, если партия выиграна, иначе `match`;
`next.open.length === 2` → `miss`; иначе `flip`.

## Состояние приложения (UI, не хранится)

`screen: 'home' | 'cards'`; текущая партия `{ level, cardSet, game }` — сохраняется при переходе в меню;
при входе в «Карточки» создаётся новая, если её нет, изменился уровень или набор картинок.

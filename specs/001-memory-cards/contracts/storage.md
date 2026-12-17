# Contract: данные в localStorage

Все значения — JSON-строки. Ключи с версией формата `v1`; несовместимое изменение формата — новый ключ `v2`
с переносом из `v1`.

## `flip:v1:settings`

```json
{ "lang": "ru", "sound": true, "cardSet": "animals", "memorizeSeconds": 15,
  "colorCount": 10, "extraColors": true, "uniqueColors": true,
  "equationLevel": "easy", "equationTypes": ["linear", "logarithmic"], "sudokuLevel": "easy" }
```

- `lang`: `"ru" | "en"`
- `sound`: `true | false`
- `cardSet`: `"animals" | "food" | "transport" | "nature" | "play"`
- `memorizeSeconds` (фича 004): `5 | 10 | 15 | 20 | 30` — время на запоминание в режиме «Цвета». Нет поля (данные
  до фичи 004) или неверное значение — `15`.
- `colorCount` (фича 006): `6 | 8 | 10 | 12 | 14` — сколько цветов запоминать. Нет поля или неверное значение — `10`.
- `extraColors` (фича 005): `true | false` — есть ли в палитре «Цветов» цвета, которых не было в примере. Нет поля или
  неверное значение — `true`.
- `uniqueColors` (фича 005): `true | false` — набор сильно различающихся цветов или прежний. Нет поля или неверное
  значение — `true`.
- `equationLevel` (фича 007): `"easy" | "medium" | "hard"` — сложность «Уравнений». Нет поля или неверное значение —
  `"easy"`.
- `equationTypes` (фича 007): массив из `"linear" | "quadratic" | "power" | "exponential" | "logarithmic" | "radical"` —
  отмеченные типы. Неизвестные значения отбрасываются; нет поля, не массив или пусто — все типы.
- `sudokuLevel` (фича 009): `"easy" | "medium" | "hard" | "extreme" | "insane" | "impossible"` (два последних — фича 010) —
  сложность «Судоку». Нет поля или неверное значение — `"easy"`.

Неизвестные поля игнорируются. Неверное поле заменяется значением по умолчанию (`data-model.md`, Settings).

## `flip:v1:progress`

```json
{ "level": 3 }
```

- `level`: целое ≥ 1 — следующий непройденный уровень. Иначе — `1`.

## `flip:v1:sudoku-games` (фича 009)

Незаконченные игры, не больше одной на уровень:

```json
{ "hard": { "givens": "530070000…", "solution": "534678912…", "values": "534070000…",
            "notes": [0, 0, 0, 5, "…81 число"], "hinted": [2], "elapsedMs": 754000 } }
```

- Ключи — уровни (`sudokuLevel`). `givens`, `solution`, `values` — по 81 цифре, `0` — пусто.
- `solution` — верно заполненное поле; `givens` и клетки `hinted` совпадают с ним; `values` содержит все цифры условия.
- `notes` — 81 целое 0–511, бит `1 << (цифра − 1)`; `hinted` — номера клеток 0–80; `elapsedMs` — число ≥ 0.
- Любое нарушение — игры этого уровня нет, остальные читаются.

## `flip:v1:sudoku-stats` (фича 009)

```json
{ "easy": { "played": 5, "solved": 3, "bestSeconds": 312, "totalSeconds": 1100 } }
```

- По уровню: `solved` — целое ≥ 1, `bestSeconds` и `totalSeconds` — целые ≥ 0, `bestSeconds * solved ≤ totalSeconds`.
  Иначе или без ключа — уровень без решений (`0`, `null`, `0`).
- `played` (фича 010) — все законченные игры, и с подсказками: целое ≥ `solved`. Нет поля (данные до фичи 010) или неверное
  значение — равно `solved`.

## Ошибки

- Ключа нет, JSON не разбирается, `localStorage` недоступен или бросает исключение — используются умолчания,
  приложение работает; запись при ошибке молча пропускается.

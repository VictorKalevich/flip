# Data Model: Режим «Цвета»

> `ColorRound.palette`, набор цветов и правила `placeColor`/`tapSlot` — в редакции фичи
> [005](../005-color-options/plan.md); количество цветов и `verdict` — фичи [006](../006-color-count/plan.md).

## ColorId (данные)

`'red' | 'orange' | 'yellow' | 'green' | 'lightblue' | 'blue' | 'purple' | 'pink' | 'brown' | 'black' | 'white' | 'gray'`
— порядок палитры на экране. Цвет на экране — токен `--swatch-<id>` (`docs/design/design.md`), название — словарь
`colorNames`.

## ColorRound (раунд, только в памяти экрана)

| Поле | Тип | Правило |
|---|---|---|
| `sample` | `ColorId[10]` | 10 разных цветов в случайном порядке |
| `answer` | `(ColorId \| null)[10]` | каждый цвет не больше одного раза |
| `active` | `number \| null` | выбранная ячейка 0–9 или ни одной |
| `phase` | `'memorize' \| 'recall' \| 'result'` | |
| `phaseStartedAt` | мс | начало текущей фазы |

Константы: `STRIP_LENGTH = 10`, `MEMORIZE_MS = 10 000`, `RECALL_MS = 60 000`.

### Переходы

```text
newRound(rng, now)  → memorize, answer = 10 × null, active = 0, phaseStartedAt = now
tick(r, now):
  memorize и now − start ≥ MEMORIZE_MS → recall, start = start + MEMORIZE_MS (затем проверка recall)
  recall и now − start ≥ RECALL_MS     → result, start = start + RECALL_MS
  иначе                                → тот же объект
placeColor(r, c)   (только recall, active ≠ null):
  c уже в ячейке j → answer[j] = null; answer[active] = c; active = следующая пустая после active по кругу или null
tapSlot(r, i)      (только recall, 0 ≤ i < 10):
  i = active и answer[i] ≠ null → answer[i] = null
  иначе                          → active = i
check(r)           (только recall) → result, start = now не нужен (результат не ограничен временем)
timeLeft(r, now)   → мс до конца фазы (0 в result, не меньше 0)
```

Вне своей фазы и при неверных аргументах функции возвращают тот же объект.

## Result (вычисляется)

`scoreRound(r)` → `{ marks: boolean[10], correct }`, `marks[i] = answer[i] === sample[i]`.
`verdict(correct)`: 10 → `perfect`, 7–9 → `great`, 4–6 → `good`, 0–3 → `try`.

# STATE

## Сделано — разведены `customSelect` (кастомный селект) и `native` (<select>)
- Уточнение по замечанию: выбор нейросетки в Syntx — **кастомный селект**, не `<select>`; `.value`+`change`
  не работает, только клики по DOM.
- В `SELECTORS.md`: `kind: select` переименован в **`customSelect`** (пример Syntx: `model` с `levels[]`),
  добавлен отдельный **`kind: native`** для настоящего `<select>` (`selector`, `models` — значения опций,
  нативный сеттер + `input`/`change`, без кликов). В §2.1 — предупреждение об этом и таблица `variant`:
  `dropdown` (кнопка+поповер), `inline` (`role=radiogroup` чипы), `segmented`, `input` (автокомплит);
  для `inline`/`segmented` `levels` из одного уровня без `open`.
- `PROTOCOL.md`: §2.3 — `customSelect` (клики, `attr→template→text→contains`, `select-failed` + `shown`),
  `native` отдельно; §2.4 — добавлен `set{key,value}` для нативных контролов, `select` — для `customSelect`;
  §10 п.2 — «кастомный селект (`kind: customSelect`: клики по DOM, `.value`/`change` не работает)».

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`.

## Следующий шаг
- Код: `src/sets/controls.js` — реализация `customSelect` (open→wait→match→click→check `current`),
  `native` (setter), `toggle`, `tabs`; `probe mode:options` для обоих.

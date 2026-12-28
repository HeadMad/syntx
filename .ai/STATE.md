# STATE

## Сделано — кастомные контролы в наборах селекторов: `select` (модель), `toggle`, `tabs`
- Скрин Syntx: «Выбор модели» — не `<select>`, а **два кастомных дропдауна** (семейство `Claude` → пресет
  `Claude Haiku 5.5`), ниже «Возможности» (`Размышление`, `Планирование`) и «Инструменты» (`Поиск в
  интернете`, `Интерпретатор кода`, `Терминал`, `Файлы`, `Графики`) — тумблеры, «Системный промпт» — textarea
  + вкладки «Общий / Для модели».
- `SELECTORS.md` §2.1 (новый): `kind: select` с `levels[{open, list, option, current}]`; алгоритм — открыть →
  ждать `list` (до `wait`=600 мс) → видимые опции (`[role=option]`, `li`, `button`, `aria-disabled!=true`) →
  сопоставить `attr` → `template` → `text` → `contains` (нормализация: trim, пробелы, срезать `∞`/`%`/цены) →
  клик → ждать, что `current` содержит метку (до `wait×3`) → следующий уровень → `Escape`; провал —
  `select-failed` + `errors.shown:[…]`. `models` — допустимые значения, в задаче ищем без регистра/подстрокой.
- `kind: toggle`: `selector` + `state` (`aria-checked`|`data-state`|`class`); клик → перечитать → `toggle-failed`.
  `kind: tabs`: `options[{value,selector}]` по `aria-selected`. Пример набора Syntx в §2 обновлён
  (`model`, `thinking`, `planning`, `web`, `terminal`, `sysPrompt`, `sysScope`).
- `probe` теперь `mode: count|text|state|options` — `options` раскрывает список, отдаёт подписи и закрывает
  `Escape` (клик разрешён только в этом режиме). Мастер: кнопка «Прочитать опции». Редактор набора умеет
  levels/state/options.
- `PROTOCOL.md`: §2.3 — новые пояснения и `probe`; новая **§2.4** «Действия с полями набора» — `fill`,
  `click`, `select`, `toggle`, `switch` (в debug/мастере запрещены, кроме `probe`); §9 — `src/sets/controls.js`;
  §10 п.2 переписан под кастомный дропдаун.

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`.

## Следующий шаг
- Код: `src/sets/controls.js` (select-каскад, toggle, tabs, нормализация опций) + `probe mode:options`
  → затем `src/wizard/` и миграция `bindings[].selectors`.

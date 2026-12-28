# STATE

## Сделано — реальные селекторы Syntx по снятой разметке `.settings-dialog`
- `SELECTORS.md` §2: пример набора `syntx-text` переписан на **реальные селекторы** из разметки:
  `root: .settings-dialog`; модель — `customSelect` из двух уровней: Element Plus `el-select`
  (`[data-cy=ai-select-dialog-dropdown-menu] .el-select__wrapper`, опции `.el-select-dropdown__item`,
  значение `.dialog-ai-select__option-label`) → кастомный `[data-cy=model-select-value]`
  (значение `.model-select__value-label`); тумблеры — `[data-cy=toggle-llm-…]` (thinking, planning,
  tool-search/code/shell/files/charts), состояние `input.el-switch__input[aria-checked]`;
  `sysPromptOn` `[data-cy=system-prompt-switch]`, `sysPrompt` `[data-cy=system-prompt-text-input]`,
  `sysScope` `[data-cy=general-or-model-switch]` (on = «Для модели»); filter: `[data-cy=model-filter]`
  (+`model-filter--open`), чипы `model-filter-free`/`level-1…4` (`kind: chip`), `model-filter-reset`;
  `.settings-dialog__confirm` / `__close`.
- Схема: у набора `root` (область поиска), у уровня `customSelect` — `item` (селектор опций, глобально),
  `list` — необязателен; у `toggle` — `click` (куда кликать) отдельно от `selector` (где читать `state`).
- §2.1: поповеры телепортируются в `body` → `item`/`list` ищем `document.querySelectorAll`, только видимые
  (`offsetParent !== null`), при нескольких — последний; после выбора `Escape`.
- §2.2 (новый): таблица «что → селектор» по реальной разметке + особенности Element Plus
  (`el-switch`, `el-select` — readonly combobox, `el-textarea` — нативный сеттер+`input`/`change`).
- `PROTOCOL.md` §2.3: `toggle.click`, телепорт поповеров; журнал в `PROJECT.md`.

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`.

## Следующий шаг
- Код: `src/sets/controls.js` — `customSelect` (open→wait→видимые item→match→click→check `current`),
  `toggle` (state + click), `chip`, `native`; `probe mode:options|state`; `root`-скоуп.

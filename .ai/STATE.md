# STATE

## Сделано — селекторы Syntx: пресеты моделей сняты (уровень 2 минус «стоп»)
- Уровень 2 `customSelect` (пресеты): открыть `[data-cy=model-select-value]`, список
  `[data-cy=model-select-list]`, опции `button.model-select__item` (текст = имя модели, напр. `Claude Haiku 5.5`),
  выбранная `.model-select__item--selected`, бесплатная `[data-cy=model-free]`, рейтинг `[data-cy=model-performance]`.
  Поповер `.el-popper.model-select-popper` (fixed, телепорт в body, закрытый `display:none`).
  Матч — `{"by":"text","value":"{{model}}"}` (слаг в `data-cy` не годится: у `haiku-4-5` дата `20251001`).
- Слаги Claude: fable-5-2, opus-5-6, sonnet-5-6, fable-5-1, opus-5-5, sonnet-5-5, haiku-5-5 (беспл., дефолт),
  fable-5, sonnet-5, opus-5, opus-4-8, opus-4-7, opus-4-6, sonnet-4-6, haiku-4-5-20251001 (беспл.).
- Уровень 1 (семейство) — `data-cy=ai-claude|ai-chatgpt|ai-gemini|ai-grok|ai-deepseek|ai-perplexity|ai-qwen|ai-zai|ai-kimi`.
- Зафиксировано в `SELECTORS.md` §2.1: правило «последний уровень получает `{{model}}`», §2.2 — строки пресета/слагов;
  `PROTOCOL.md` §2.3 — пункт про пресеты; `PROJECT.md` — запись журнала.

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`.

## Следующий шаг
- Код `src/sets/controls.js`: `customSelect` (open→wait list→видимые item→match by attr/template/text/contains→click→
  проверить `current`), `toggle` (state+click), `chip` (`is-active`), `native`; раскрытие карточек `.settings-card__body--open`,
  поповеры — только видимые.
- Осталось снять: `data-cy` кнопки «стоп» во время генерации.

# STATE

## Сделано — селекторы Syntx закрыты полностью (модель, фильтр, настройки, чат)
- Модель `customSelect`, 2 уровня: семейство (`li.el-select-dropdown__item[role=option]`, `data-cy=ai-*`) и пресет
  (`button.model-select__item`, `option: {by:"text", value:"{{model}}"}`; список `[data-cy=model-select-list]`,
  выбранная `--selected`, бесплатная `[data-cy=model-free]`). Поповеры — телепорт в body, брать только видимые.
- Фильтр: `kind: chip`, нажатый — `is-active`, сброс `[data-cy=model-filter-reset]`.
- Настройки: сайдбар `.settings-layout` (карточки свёрнуты → клик по `[data-cy=settings-card-header]` или «Открыть все»)
  и модалка `.settings-dialog`; `confirm` не обязателен (выбор применяется сразу).
- Чат: `.chat-message[data-is-bot]`, `[data-cy=bot-message-text]`, `processing="false"` = конец;
  `send` = `button.send-actions__send[data-cy=chat-input-send-btn]`, `stop` = `button.send-actions__stop[data-cy=chat-input-stop-btn]`
  (видна только при генерации). Готовность ввода = stop нет и `send` `aria-disabled="false"`.
- Доки: `SELECTORS.md` §2 (JSON + `stop`), §2.1 (правило `{{model}}`), §2.2 (модель/фильтр/карточки/композер), §2.3 (чат);
  `PROTOCOL.md` §2.3 (правила движка), §2.4 (`op: chip`).

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`.

## Следующий шаг
- Код `src/sets/controls.js`: `customSelect` (open→wait list→видимые item→match attr/template/text/contains→click→
  проверить `current`), `toggle` (state+click), `chip` (`is-active`), `native`; раскрытие карточек; ожидание
  «stop исчез → send активен» перед вводом и чтением ответа. Белых пятен по разметке Syntx не осталось.

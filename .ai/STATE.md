# STATE

## Сделано — селекторы Syntx по новой разметке (поповер моделей, чат, сайдбар)
- Модель: уровень 1 — семейство, `li.el-select-dropdown__item[role=option]` c `data-cy=ai-claude|ai-chatgpt|…`
  (`ai-gemini|ai-grok|ai-deepseek|ai-perplexity|ai-qwen|ai-zai|ai-kimi`), подпись `.ai-select__option-label`,
  поповер `.el-popper.model-dropdown-popper` → `.el-select-dropdown` (телепорт в body, закрытый `display:none`).
  Уровень 2 — пресет `[data-cy=model-select-value]`, список пресетов ещё НЕ снят.
- Чипы фильтра: `kind: chip`, нажатый — класс `is-active`. Сброс — `[data-cy=model-filter-reset]`.
- Настройки в двух видах: сайдбар `.settings-layout` (карточки свёрнуты, композер `.chat-input` внутри,
  вкладки `.settings-layout__tab` «Промпт»/«О модели», `reset-chat-settings-btn`, `hide-all-chat-settings-btn`
  = «Открыть все») и модалка `.settings-dialog` (`__close`, `__confirm`).
- «Подтвердить» необязателен: на широком экране кнопки нет, выбор применяется сразу → движок не ждёт confirm.
- Чат: лента `.chat-content__wrapper`, `.chat-message[data-id][data-is-bot]`, юзер `[data-cy=user-message-text-item]`,
  ответ `[data-cy=bot-message-text]`, конец генерации `.bot-text-message[processing="false"]`,
  композер `textarea[data-cy=chat-input-prompt]`, send `[data-cy=chat-input-send-btn]`,
  вложения `.upload-actions input[type=file]` (data-cy счётчик — не использовать), шестерёнка `.form-settings__gear`,
  deep research `[data-cy=toggle-llm-deep-research]`.
- Доки: `SELECTORS.md` §2 (пример JSON, `kind: chip`), §2.1 (chip), §2.2 (реальные селекторы), §2.3 (чат);
  `PROTOCOL.md` §2.3 (правила: карточки, confirm, processing, поповеры, динамичные data-cy), §2.4 (`chip`).

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md`, `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`.

## Следующий шаг
- Код `src/sets/controls.js`: `customSelect` (open→wait→видимые item→match→click→current), `toggle` (state+click),
  `chip` (клик по классу `is-active`), `native`; раскрытие карточек перед работой; `probe mode:options|state`.
- Осталось снять: список пресетов модели (`model-select`) и `data-cy` кнопки «стоп».

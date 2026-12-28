# STATE
## Сделано — стандартный набор селекторов Syntx применяется к каждому проекту
- Новый модуль `apps/extension/src/selectors.js`: `DEFAULT_SELECTORS` (по разметке из `docs/SELECTORS.md` §2.2–2.3) —
  input `textarea[data-cy=chat-input-prompt]`, send `button.send-actions__send[data-cy=chat-input-send-btn]`,
  canvas `.chat-content__wrapper`, user `.chat-message[data-is-bot="false"]`, assistant `.chat-message[data-is-bot="true"]`,
  model `[data-cy=model-select-value]`, modelOption `button.model-select__item`, `message` — пусто.
  Плюс `SELECTOR_KEYS`, `defaultSelectors()`, `withSelectorDefaults(raw)` (пустое поле → стандарт, лишние ключи режутся).
- `background.js`: `SELECTOR_KEYS` импортируется, `normalizeSelectors()` возвращает `withSelectorDefaults(...)`;
  `resolveBinding()` отдаёт биндинг с уже подставленными стандартами → `content:hello` и все действия content script
  работают без изменений в `content.js`.
- `app/app.js`: новый биндинг создаётся с `defaultSelectors()`. `app/settings.js`: поле показывает сохранённое значение,
  а при пустом — `DEFAULT_SELECTORS[field.key]` (очистка поля = возврат к стандарту, запись значения = переопределение
  для конкретного проекта).
- `manifest.json`: `src/selectors.js` добавлен в `web_accessible_resources` (нужен фрейму окна).
  `apps/extension/package.json`: `selectors.js` в `check`. Документация: `docs/SELECTORS.md` §2.4, журнал в `PROJECT.md`.
- Проверено: `node --check` по всем изменённым файлам, `manifest.json` валиден, `withSelectorDefaults` —
  8 ключей, кастомное значение сохраняется, пустое заменяется стандартом, `undefined` → полный стандарт.

## Изменённые файлы
- `apps/extension/src/selectors.js` (новый), `background.js`, `app/app.js`, `app/settings.js`, `manifest.json`,
  `apps/extension/package.json`, `apps/extension/docs/SELECTORS.md`, `PROJECT.md`, `.ai/STATE.md`.

## Следующий шаг
- Проверить в браузере: привязать страницу → поля «Селекторы» заполнены стандартами; правка поля сохраняется и
  перекрывает стандарт; очистка возвращает стандарт.

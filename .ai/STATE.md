# STATE

## Сделано (последний шаг) — `apps/extension`: колонка браузера без дубля окна, возврат по иконке, шапка скрыта
- Наплыв оставался на странице: `hello()` в content.js не перечитывал `layout` из storage. Теперь `hello()` → `loadSettings()` → `syncPanel()`.
  Плюс панель при старте шлёт `panel:ready`: фон сбрасывает `sidePanelPending`, ставит `panelOpen:false` при `docked` и шлёт `content:refresh` во все вкладки.
- Клик по иконке расширения (`chrome.action.onClicked`): если `docked` и панель открыта → возврат к наплыву (`docked:false, panelOpen:true`,
  `closeSidePanel`, `content:refresh`); если `sidePanelPending` (колонка ждёт жеста) → открывает панель.
- В surface=side (колонка) крестик не рендерится (`panel-close` только в embedded); CSS `html[data-surface='side']`: `.brand` скрыт,
  `.top` — fixed-угол без фона, `.head-actions` плавающей плашкой, `.content` padding-top 44px.
- `settings.sidePanelPending` — флаг «колонка ждёт клика по иконке» (deferred-фолбэк).

## Изменённые файлы
- `apps/extension/src/{content.js,background.js,app/app.js,app/app.css}`, `apps/extension/README.md`.

## Проверено
- jsdom-тесты: app, side (нет крестика, шлёт `panel:ready`, кнопка → `panel:undock`), content — зелёные. `npm run check` ок.

## Следующий шаг
- В Chrome: из наплыва → колонка (на странице окна нет) → клик по иконке → назад наплыв; проверить, что в колонке нет шапки/крестика,
  меню (⋮) в углу открывается.

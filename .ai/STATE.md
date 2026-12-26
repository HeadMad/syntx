# STATE

## Сделано (последний шаг)
- `apps/extension` 0.2: интерфейс и настройки.
  - Шапка: кнопка настроек + меню (⋮) — иконковые табы расположения (popup / side panel / встроенная панель в страницу) + сторона (слева/справа) + ползунок ширины (300–860px, плюс ресайз мышью в content.js) + переключение темы. `background.js`: `applyLayout` (action.setPopup / sidePanel.setPanelBehavior), в embedded клик по иконке открывает/скрывает панель.
  - Popup: фиксированная ширина 400px (`html[data-surface='popup']`), не схлопывается на странице проекта; ре-рендер только при изменении состояния (snapshot).
  - Иконки — локальный шрифт Material Symbols (`src/fonts/material-symbols-outlined.woff2`, 4MB, ligatures), эмодзи убраны. `ui.js`: esc/icon/fmtTime/setByPath.
  - Настройки (`settings.js`, 5 вкладок): Селекторы (input/send/canvas/user/assistant/model/modelOption + пикер `ads_click`: outline по ховеру, клик → CSS-селектор → storage; Esc/отмена), Нейросети (каталог `src/catalog.json` из protocol: модели, роли, функции, temperature, промпт), Промпты (общий, словарь `COMMAND_DICTIONARY`, промпты моделей, отправка в чат), Переписка (keep N, подсчёт и удаление ранних сообщений из DOM), Оркестратор (single/router/orchestrator, модель и промпт оркестратора, правила match→модель/роль/промпт).
  - `background.js`: `picker:start/cancel`, `picker:result` → сохранение селектора; `history:count/trim`; маршрутизация `matchRoute` (assign/role из команды или правила), `pump` переключает модель (`content:set-model`, run.activeModel) и добавляет «Исполнитель/Роль» в задачу; `content:hello` пишет lastSeenAt не чаще 60с.
  - `content.js`: пикер, история, setModel (select или кастомный дропдаун), встроенная панель iframe (`?embedded=1`), перечитывает привязку при изменении storage.bindings.
- Проверено в Chromium (Playwright): режимы popup/side/embedded, ресайз/сторона, тема, пикер (hover outline → #prompt), модели/промпты/правила, маршрутизация next → gemini + роль, подсчёт/обрезка истории (4+4 → 1+1), цикл агента. Ошибок нет.

## Изменённые файлы
- apps/extension/{manifest.json, package.json, README.md, src/background.js, src/content.js, src/commands.js, src/catalog.json, src/fonts/*, src/app/{app.js,app.css,ui.js,settings.js}}
- PROJECT.md, .ai/STATE.md

## Следующий шаг
- Перезагрузить расширение в chrome://extensions (обновились manifest/permissions/fonts), проверить на реальном чате: селекторы, переключатель модели, оркестратор.

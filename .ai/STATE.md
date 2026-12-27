# STATE

## Сделано (последний шаг)
- `apps/extension` 0.3: единое отображение — плавающее окно на странице.
  - Удалены popup (`default_popup`), Side Panel (`side_panel`, permission `sidePanel`) и выбор режимов в меню. `background.js`: `disableLegacySurfaces()` вместо `applyLayout`; клик по иконке всегда переключает `settings.layout.panelOpen` и шлёт `content:refresh`.
  - `content.js`: плавающее окно (iframe `?embedded=1`), видно на любой странице при `layout.panelOpen` (без привязки). Перетаскивание за шапку (полоса `[data-syntx-drag]` поверх шапки iframe слева от кнопок, 112px справа), 8 ресайз-ручек `[data-syntx-resize]` (грани и углы, курсоры ns/ew/nwse/nesw-resize), прилипание к левому/правому краю (зона 28px) с превью `#syntx-snap-preview` → `snapped: 'left'|'right'`, высота 100vh, тянется только внутренняя грань (до 60% окна и 900px), отрыв от края перетаскиванием за шапку. Pointer capture + iframe pointer-events off на время жеста. Геометрия: `settings.layout = {x, y, width, height, snapped, panelOpen}`, `persistLayout` (debounce 60мс); миграция `mode/side/width`: embedded → snapped, popup/side → закрыто.
  - `ui.js` / `background.js`: новый `normalizeLayout` (MIN 320×360, legacy-миграция).
  - `app.js`: убраны layout-mode/layout-side/`setLayout`/ползунок ширины, `applySurface` всегда 'embedded', в меню — подсказка о перетаскивании + тема. `app.css`: только `html[data-surface='embedded']`, `.menu-hint`.
  - Проверено в jsdom: панель создаётся, drag к левому краю → snap left (0px, 100vh, ручка e), ресайз сайдбара 420→520, отрыв → floating 400,170 520×620, ресайз se/nw, drag к правому краю → snap right. `node --check` по всем файлам. В реальном Chromium НЕ проверено (браузера в песочнице нет).

## Изменённые файлы
- apps/extension/{manifest.json, README.md, src/background.js, src/content.js, src/app/{app.js,app.css,ui.js}}
- PROJECT.md, .ai/STATE.md

## Следующий шаг
- Перезагрузить расширение в chrome://extensions и проверить в реальном браузере: перетаскивание за шапку, ресайз за все грани/углы, прилипание к краям и отрыв от них, клик по иконке (открыть/скрыть), кнопка × в шапке, сохранение геометрии после перезагрузки вкладки.

## Ранее (0.2)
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

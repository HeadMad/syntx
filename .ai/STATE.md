# STATE

## Сделано (последний шаг) — `apps/extension` 0.3.1: доработки окна на странице
- `app/app.js`: шапка — кнопка меню (⋮) и крайний правый крестик; настройки переехали в меню (`⋮ → «Настройки»`).
  Крестик шлёт `postMessage({ source:'syntx-panel', type:'close' })` родителю (`content.js` убирает окно сразу, не дожидаясь фона),
  плюс дубль `ui:action → panel:close`. `postPanelMetrics()` отдаёт в `content.js` ширину блока кнопок и высоту шапки.
  Кнопка `panel-dock` (иконка `view_sidebar` / `close_fullscreen`) — только у пристыкованного окна.
  `saveSettings` больше не затирает `settings.layout` (геометрией владеет `content.js`).
- `app/app.js` + `app/app.css`: исчезающий скроллбар — нативные скрыты (`scrollbar-width: none`), вместо них плавающий `.scroll-thumb` (появляется при прокрутке, исчезает через 0.9 с, тянется мышью), макет не сдвигается.
  Адаптивность форм: `minmax(min(100%, …), 1fr)`, `min-width:0`/`max-width:100%` у полей, `min(268px, 100vw-16px)` у меню,
  `@media (max-width:360px)` — компактные отступы. Иконка `more_vert` в подсказке вместо `settings`.
- `content.js`: `layout.docked` в `normalizeLayout`/`DEFAULT_LAYOUT`; `applyPageDock()` — `html` получает `margin-right|left` на ширину окна, страница сжимается, при закрытии/отрыве отступ снимается;
  `toggleDock()` (+ сообщение `content:panel-dock`), `closePanel()` (снимает окно, `panelOpen:false`), `writeLayout()`.
  Исправлен ресайз правого снэпа: `delta = snapped === 'right' ? -dx : dx` (тянем влево — шире). Живое обновление отступа при ресайзе.
  Слушатель `message` от iframe (`event.source === iframe.contentWindow`): `close`, `toggle-dock`, `metrics` (полоса drag не лезет на кнопки).
- `background.js`: `docked` в `normalizeLayout`, действие `panel:dock`. `app/ui.js`: `docked` в `normalizeLayout`/`DEFAULT_LAYOUT`.
- Проверено в jsdom: снап вправо/влево, ресайз внутренней грани в обе стороны, док/анкдок, отступ страницы, отрыв драгом,
  закрытие крестиком (после чужого `source` окно живёт), метрики шапки, пункты меню, тумб скроллбара, сохранение настроек не рушит layout.
  `npm run check` — ок. В реальном Chromium не проверено (браузера в песочнице нет).

## Изменённые файлы
- `apps/extension/src/app/{app.js,app.css,ui.js}`, `src/{content.js,background.js}`, `manifest.json` (0.3.1), `README.md` (раздел 0.3).

## Следующий шаг
- Проверить в Chromium реальный док (страницы с `position:fixed` шапками не сжимаются — при необходимости добавить `body`-отступ) и что полоса drag не перекрывает `panel-dock` при узком окне.

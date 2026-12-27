# STATE

## Сделано (последний шаг) — `apps/extension` 0.4.0: два режима вкладками + колонка браузера
- `manifest.json`: вернули `"side_panel": {"default_path": "src/app/index.html"}` и permission `sidePanel`.
- Модель `settings.layout = { x, y, width, height, mode, side, snapped, browserDock, panelOpen }`:
  `mode` — вкладка `'window' | 'sidebar'`; `side` — сторона сайдбара; `snapped` — наплыв к краю (только в sidebar);
  `browserDock` — окно вынесено в колонку браузера (chrome.sidePanel), на странице его нет. Поле `docked` и отступ
  `html{margin}` убраны — макет страницы больше не сжимается. `normalizeLayout` обновлён в `content.js`, `background.js`, `app/ui.js`
  (старые `mode: popup|side|embedded` и `snapped` мигрируют).
- `content.js`: `setMode(mode)` по вкладкам (`postMessage {type:'set-mode'}` из iframe), драг к краю → `mode:'sidebar'` + наплыв,
  драг от края → `mode:'window'` плавающее, `syncPanel()` не рисует окно при `browserDock`, удалены `applyPageDock`/`toggleDock`.
- `background.js`: `panel:open-side` (`chrome.sidePanel.open({windowId})` + `browserDock:true, panelOpen:false`),
  `panel:undock` (вкладка из колонки → окно на странице, колонка закрывается), `panel:close-side`;
  `openSidePanel/closeSidePanel` (`sidePanel.close` → фолбэк `setOptions enabled:false→true`); клик по иконке при `browserDock` открывает колонку.
- `app/app.js`: в шапке вкладки `.seg.mode-tabs` (`open_in_new` / `view_sidebar`), кнопка «встроить в окно браузера»
  (`dock_to_left|dock_to_right`, только в sidebar на странице), крестик всегда (на странице — `panel:close`, в колонке — `panel:close-side`);
  `applySurface()` → `surface='embedded'|'side'`; подсказка в меню обновлена. `app.css`: `.mode-tabs`, `html[data-surface='side'] body`.
- Проверено в jsdom (`test-content.mjs`, `test-app.mjs`, `t2.mjs`): вкладки, снап/отрыв, `set-mode`, скрытие окна при `browserDock`,
  `panel:open-side`/`undock`/`close-side` в фоне, крестик, метрики, скроллбар. `npm run check` — ок.
  В реальном Chromium не проверено (браузера в песочнице нет): жест пользователя для `sidePanel.open` и закрытие колонки.

## Изменённые файлы
- `apps/extension/src/app/{app.js,app.css,ui.js}`, `src/{content.js,background.js}`, `manifest.json` (0.4.0), `README.md`.

## Следующий шаг
- Проверить в Chrome: `sidePanel.open()` из iframe (жест через `runtime.sendMessage`), закрытие колонки (`sidePanel.close`/`setOptions`),
  что после `panel:undock` окно появляется в активной вкладке без перезагрузки страницы.

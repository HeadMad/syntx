# STATE

## Сделано (последний шаг) — `apps/extension`: рабочее переключение «наплыв ↔ встроено в макет»
- Причина бага: `chrome.sidePanel.open()` требует жеста пользователя в контексте расширения; из iframe на странице через
  service worker жест не передаётся → вызов падал, окно оставалось наплывом.
- Встроенный режим переделан на локальный (без sidePanel): `layout.docked` (`content.js` `toggleDock()` + `applyPageDock()`).
  При `docked` окно остаётся у края, а макет страницы сжимается на его ширину (`margin-left/right` на `documentElement`).
- Поток: кнопка `panel-dock` в шапке iframe → `postMessage({type:'toggle-dock'})` → `content.js` переключает `docked`,
  обновляет геометрию/отступ и пишет `layout.docked` в storage; активность кнопки (`aria-pressed`, класс `active`) — из `layout.docked`.
- Потянули за шапку из встроенного режима → `docked=false`, отступ страницы снимается, окно становится плавающим.
  Закрытие окна/крестик и `syncPanel` тоже снимают отступ страницы.
- Поле `browserDock` переименовано в `docked` в `content.js`, `background.js`, `app/ui.js`; из фона удалены `panel:open-side`,
  `panel:undock`, `openSidePanel` и ветка в `action.onClicked`; `setMode` остался для совместимости.

## Изменённые файлы
- `apps/extension/src/{content.js,background.js,app/app.js,app/ui.js}`, `apps/extension/README.md`.

## Следующий шаг
- Проверить в Chrome на живом сайте: сжатие страницы (`margin` на `html`) для fixed-макетов чатов, ресайз встроенного окна
  (ширина отступа обновляется через `applyGeometry`), драг из встроенного режима.

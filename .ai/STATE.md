# STATE

## Сделано (последний шаг) — `apps/extension`: одна кнопка-переключатель вместо вкладок режима
- Убраны вкладки режима из шапки (`panel-mode`, `.mode-tabs`) и их CSS; в шапке по умолчанию только меню и крестик.
- Плавающее окно (по умолчанию, `mode:'window'`) — без доп. иконок; примагничивание к краю при драге → `mode:'sidebar'`, наплыв на всю высоту.
- У наплыва в шапке одна кнопка `panel-dock` (`dock_to_left|dock_to_right` по `side`): не активна → `panel:open-side`
  (колонка браузера `chrome.sidePanel`, `browserDock:true, panelOpen:false`); в колонке та же кнопка активна → `panel:undock {mode:'sidebar'}`
  возвращает наплыв на страницу; потянули за шапку — снова плавающее окно.
- `app.js`: `renderHeader()` — `inColumn = !IS_EMBEDDED`, `dockActive = inColumn || browserDock`, кнопка только при `mode==='sidebar'`;
  подсказка в меню обновлена. `README.md` переписан под три состояния. Тесты jsdom обновлены (вкладок нет, кнопка активна в колонке,
  повторное нажатие → `panel:undock`, у плавающего окна только меню/крестик) — зелёные; `npm run check` ок.

## Изменённые файлы
- `apps/extension/src/app/{app.js,app.css}`, `README.md`.

## Следующий шаг
- Проверить в Chrome: открытие `chrome.sidePanel.open()` из iframe (жест через `runtime.sendMessage`), закрытие колонки
  (`sidePanel.close`/`setOptions`), что после `panel:undock` наплыв появляется в активной вкладке без перезагрузки.

# STATE

## Сделано (последний шаг) — `apps/extension`: колонка и наплыв больше не дублируются, иконка переключает обратно
- Причина дубля: `chrome.sidePanel.close()` есть не во всех Chrome, а фолбэк `enabled:false/true` подряд панель не закрывал →
  наплыв возвращался, а колонка оставалась. Плюс состояние «где окно» не знало, открыта ли панель на самом деле.
- Панель держит порт `syntx-sidepanel` (`chrome.runtime.connect` в app.js, переподключение при перезапуске SW, `pagehide` → disconnect).
  Фон: `sidePanelAlive`; `syncSidePanelOpened()` → `docked:true, panelOpen:false` + `content:refresh` во все вкладки;
  `syncSidePanelClosed()` → если `docked`, то `docked:false, panelOpen:false` (нативный крестик). При нашем возврате `docked` снимается ДО закрытия.
- `closeSidePanel`: `sidePanel.close()` если есть, иначе `setOptions({tabId, enabled:false})`; `openSidePanel` перед открытием ставит `enabled:true`.
- `chrome.action.onClicked`: `docked` + порт жив → наплыв + закрыть колонку; `docked`, порта нет → открыть колонку; иначе тоггл наплыва.
- `content.js`: слушатель storage применяет layout всегда (без гейта по `dragState`) + `reconcileLayout()` раз в 1.5 с (самокоррекция).
- `panel:ready` → `syncSidePanelOpened()`; `panel:open-side`/`panel:undock` → `refreshAllTabs()`.

## Изменённые файлы
- `apps/extension/src/{content.js,background.js,app/app.js}`, `apps/extension/README.md`.

## Проверено
- Новый bg-тест (мок chrome): 15 проверок — порт/`panel:ready`, клик по иконке в колонке (docked=false, panelOpen=true,
  `enabled:false` без мгновенного `enabled:true`), нативный крестик, `docked` без панели → открыть колонку. Все зелёные.
- app / side / content тесты (включая самокоррекцию) — зелёные. `npm run check` ок.

## Следующий шаг
- В Chrome: наплыв → кнопка «в колонку» (на странице окна нет) → клик по иконке → наплыв, колонка закрылась; закрыть панель
  нативным крестиком → окна нет нигде, клик по иконке открывает наплыв.

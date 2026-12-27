# STATE

## Сделано (последний шаг) — `apps/extension` 0.4.1: режим окна через один флаг `settings.surface`
- Причина дубля: `layout` писали три контекста (страница, фон, панель), и `content.js` в `persistLayout`/`writeLayout`
  принудительно писал `docked:false, panelOpen:true`. Отложенная запись (60 мс после перетаскивания/ресайза) воскрешала
  наплыв поверх колонки, а `docked` терялся → иконка считала режим «окно на странице» и включала наплыв рядом с колонкой.
- Введён единственный источник правды: `settings.surface` = `'column'` (окно в боковой колонке браузера) | `'float'` (наплыв на странице).
  Пишут только панель колонки при загрузке (`claimColumn()`) и фон (`onClicked`, `panel:open-side`, `panel:undock`, `panel:close-side`).
- `content.js`: окно рисуется только при `surface !== 'column' && !docked && panelOpen`; `persistLayout`/`writeLayout` пишут
  только геометрию и `mode/side/snapped` (флаги режима не перетираются); `closePanel` (крестик) меняет `panelOpen` явно;
  `reconcileLayout()` раз в 1.5 с сверяет ещё и `surface`.
- Колонка: при загрузке пишет `surface='column'`, `docked:true`, `panelOpen:false` и раз в 2 с ставит `panelPingAt`.
  Если в storage `surface='float'` — рендерит заглушку «Окно открыто на странице» (кнопки «Вернуть в колонку», «Закрыть колонку»),
  пинг не идёт. Так второй копии интерфейса не бывает, даже если Chrome не закрыл панель.
- `onClicked`: `surface='column'` → `surface='float'`, `panelOpen:true`, `docked:false`, `panelPingAt:0`, `refreshAllTabs()`,
  затем `closeSidePanel` (`sidePanel.close()`, иначе `setOptions({tabId, enabled:false})`). Фрейм окна перед `sidePanel.open()`
  шлёт `panel:enable` (после возврата на страницу панель выключена для вкладки).
- `syncSidePanelOpened/Closed` уважают `surface`: заглушка своим портом режим не перебивает, а отключение порта после нашего
  закрытия колонки не стирает окно на странице.

## Изменённые файлы
- `apps/extension/src/{content.js,background.js,app/app.js}`, `apps/extension/manifest.json` (0.4.1), `apps/extension/README.md`.

## Проверено
- bg-тест (мок chrome): 18 проверок — клик из колонки → float+panelOpen, `enabled:false` без мгновенного `enabled:true`,
  порт-заглушка не перебивает режим, нативный крестик, `panel:undock`, `panel:enable`. Зелёный.
- app / side (заглушка + claim + отсутствие пинга при float) / content (surface=column убирает окно, чужие записи настроек
  его не воскрешают) — зелёные. `npm run check` ок.

## Следующий шаг
- В Chrome: наплыв → кнопка «в колонку» → на странице окна нет; клик по иконке → наплыв вернулся, колонка закрылась
  (или показывает заглушку); закрыть панель нативным крестиком → окна нет нигде.

# STATE

## Сделано (последний шаг) — `apps/extension`: настоящий режим боковой колонки браузера (`chrome.sidePanel`)
- Сжатие макета страницы (`applyPageDock`, `margin` на `documentElement`) и локальный `toggle-dock` убраны.
- `layout.docked` снова означает «окно вынесено в боковую колонку браузера» (`chrome.sidePanel`): окно браузера делится на две части.
- Открытие колонки: `app.js` `openBrowserColumn()` — жест клика есть во фрейме расширения, поэтому `chrome.sidePanel.open({windowId})`
  вызывается прямо оттуда, затем `ui:action panel:open-side {opened:true}` → фон пишет `docked:true, panelOpen:false` и шлёт
  `content:refresh` (окно со страницы убирается). Если жест не дошёл — фон пробует сам (`openSidePanel(sender)`), а при отказе
  переводит режим в ожидание (`deferred:true`) + подсказка «Колонка откроется по клику на иконку расширения» (там жест гарантирован).
- Возврат: кнопка `panel-dock` в самой колонке (surface=side, `aria-pressed="true"`) → `panel:undock {mode:'sidebar'}` → фон пишет
  `docked:false, panelOpen:true`, закрывает колонку (`sidePanel.close()` / `setOptions(enabled)`-трюк) и возвращает наплыв на страницу.
- `chrome.action.onClicked`: при `layout.docked` открывает колонку (жест из клика по иконке), иначе по-прежнему тогглит окно на странице.

## Изменённые файлы
- `apps/extension/src/{content.js,background.js,app/app.js}`, `apps/extension/README.md`.

## Проверено
- jsdom-тесты: content (окно исчезает при docked, макет страницы не трогается, возврат наплывом), app (кнопка шлёт
  `panel:open-side`, фолбэк `deferred` при отказе), side (в колонке кнопка активна и шлёт `panel:undock`). `npm run check` ок.

## Следующий шаг
- Проверить в Chrome: клик по `dock_to_right` в наплыве → окно браузера делится, расширение в колонке; в колонке клик по кнопке → назад.
- Если Chrome не отдаёт `chrome.sidePanel` из web-accessible iframe — сработает фолбэк (иконка расширения), проверить его вид.

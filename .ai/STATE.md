# STATE

## Сделано
- Найдена и исправлена причина белого экрана: в `ProjectList.svelte` на контейнере оставались `bind:this={menuRoot}` и `onfocusout={onFocusOut}` от удалённой логики меню → ReferenceError при гидратации. Атрибуты удалены.
- Проверено в headless Chromium (playwright) на локальной сборке: главная, открытие мастера, переключатель темы, страница проекта — 0 ошибок в консоли.

## Изменённые файлы
- apps/pwa/src/lib/features/ProjectList/ProjectList.svelte
- .ai/STATE.md

## Следующий шаг
- Проверить деплой на GitHub Pages (при необходимости — жёсткая перезагрузка из-за service worker).

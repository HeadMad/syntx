# STATE

## Сделано
- Устранен белый экран при загрузке: добавлен синхронный скрипт установки темы (`data-theme`) в `app.html` до рендеринга тела страницы.
- Инициализация `themeStore` и сторов в `+layout.svelte` обернута в защитные блоки `try/catch` (выполняется как синхронно, так и в `onMount`).
- Выполнена проверка `pnpm --filter pwa check` (0 ошибок) и успешная сборка.

## Измененные файлы
- apps/pwa/src/app.html
- apps/pwa/src/lib/state/themeStore/themeStore.svelte.js
- apps/pwa/src/routes/+layout.svelte
- .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

# STATE

## Сделано
- Исправлен дефолт темы: инлайн-скрипт в `app.html` и `themeStore` теперь по умолчанию используют светлую тему (`light`), если в localStorage ничего не сохранено (устранено принудительное применение тёмного экрана при первом открытии).
- Проверена сборка (`pnpm --filter pwa build` успешна).

## Измененные файлы
- apps/pwa/src/app.html
- apps/pwa/src/lib/state/themeStore/themeStore.svelte.js
- .ai/STATE.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

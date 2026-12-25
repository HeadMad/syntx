# STATE

## Сделано (последний шаг)
- Системные полосы (PWA standalone, Android). Причина синего низа: `manifest.webmanifest` кэшировался service-worker'ом (cache-first) и WebAPK держал старый `theme_color`.
- `meta theme-color` = цвет топбара: `#ffffff` (светлая) / `#161b22` (тёмная) — в `app.html` (дефолт + inline-скрипт) и `themeStore.#apply()`. Полоса над топбаром теперь цвета топбара.
- `manifest.webmanifest`: `theme_color` = `#f6f8fa` (фон страницы, цвет нижней полосы), `background_color` = `#f6f8fa`; добавлены `id: "./"` и `display_override` (форсирует обновление WebAPK).
- `service-worker.js`: `manifest.webmanifest` — network-first с фолбэком в кэш (раньше был cache-first и залипал).
- `app.css`: `body { padding-bottom: env(safe-area-inset-bottom) }` — под жестовой полосой фон страницы.
- `WorkspaceLayout.svelte`: `.top { padding-top: calc(var(--sp-3) + env(safe-area-inset-top)) }` — шапка продолжается под статус-бар своим фоном.

## Изменённые файлы
- apps/pwa/src/app.html, app.css
- apps/pwa/src/lib/state/themeStore/themeStore.svelte.js
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/service-worker.js
- apps/pwa/static/manifest.webmanifest
- .ai/STATE.md

## Следующий шаг
- На телефоне: переоткрыть PWA (WebAPK подтянет новый манифест при следующем запуске; при упорстве — переустановить).

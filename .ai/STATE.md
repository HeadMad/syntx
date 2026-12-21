# AI State

## Сделано (последняя задача)

- Репозиторий переименован в `syntx-start-prompt`; приложение перенесено из `constructor/` в корень, шаблон/расширение/промпты удалены из HEAD (живут в истории).
- Новый слой `js`: `startFields`, `systemFields`, `fieldVisibility`, `templates` (start.md + system.md), `idb`, `setFactory`; удалены `fieldCatalog`, `promptTemplate`.
- Стор `generatorState` (вместо `constructorState`): вкладки start/system, сеты в IndexedDB (`sets`), черновик и последний сет (`meta`), экспорт/импорт JSON, миграция из localStorage.
- UI: новый `UiTabs`, `SetsPanel`, `PromptForm` стал универсальным, виджеты/страница переименованы в `Generator*`.
- PWA: `manifest.webmanifest`, `sw.js` (network-first навигация, cache-first статика), иконки PNG (192/512/maskable/apple), регистрация SW в `+layout.svelte`.
- Домен: `static/CNAME = syntx.headmad.ru`, из workflow убран `BASE_PATH`, добавлены шаги `ai:sync` и `check`.
- Подводные камни: Svelte 5.63 ругается на `class:` и `{@const}` — убраны; у `templates` сначала не было `index.js` (ловит `ai:sync`).

## Изменённые файлы

- `src/lib/**`, `src/routes/**`, `src/app.html`, `static/**`, `scripts/ai-sync.mjs`, `package.json`, `.github/workflows/pages.yml`, `.gitignore`, `README.md`, `PROJECT.md`, `CLAUDE.md`, `docs/**`, `.env.example`.

## Проверка

- `npm run ai:sync` — 19 модулей, 0 нарушений; `npm run check` — 0/0; `npm run build` — ок (CNAME/manifest/sw/icons в build).
- Рендер: START-дефолт (без VPS, Pages-блок), SYSTEM (примеры скрыты/показаны), `setFactory` — ок.

## Следующий шаг

- M5: шаринг сета ссылкой (`#hash`, сжатый JSON) — без сервера.

# AI State

## Сделано (последняя задача)

- Репозиторий переведён на правила Syntx Workflow: `.ai/`, `CLAUDE.md`, `PROJECT.md`, `docs/`, `scripts/ai-sync.mjs`, корневой `package.json`.
- Конструктор разложен по слоям: 5 модулей `js`, 1 `state`, 6 `ui`, 3 `features`, 2 `widgets`, 1 `page` — все со схемами.
- Поля доступа: GitHub (логин, переменная токена, способ доступа) + условные VPS-поля (`visibleIf` по DEPLOY); дефолт — GitHub Pages.
- Права PAT считаются из опций (`patScopes`): Contents, Metadata, +Pages/Workflows (Pages), +Secrets, +Administration (private).
- Шаблон промпта: условные блоки `{{#if DEPLOY_VPS|DEPLOY_PAGES|DEPLOY_HOSTED}}`, раздел 9.1 про доступ/PAT.
- Расширение Auto-Relay в `extension/` (стоп-слова STOP_HUMAN / РАБОТА ЗАВЕРШЕНА).
- Подводный камень: Svelte 5.63 ругается на `{@const}` — форма на `$derived`-секциях.

## Изменённые файлы

- `constructor/src/lib/js/**`, `constructor/src/lib/svelte/**`, `constructor/src/routes/+page.svelte`
- `extension/**`, `scripts/ai-sync.mjs`, `.ai/**`, `docs/**`, `PROJECT.md`, `CLAUDE.md`, `README.md`, `package.json`, `prompts/initial.md`

## Проверка

- `npm run ai:sync`: 18 модулей, 0 нарушений; `npm run check`: 0/0; `BASE_PATH=/syntx-workflow npm run build` — ок.
- Рендер: дефолт (Pages), VPS, Vercel+Secrets — без незаполненных плейсхолдеров.

## Следующий шаг

- M4: автотест синхронности `prompts/initial.md` с мастер-шаблоном (в `ai:sync` или CI).

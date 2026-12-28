# STATE

## Сделано — архетип `tg-bot` переписан под официальный Telegram Serverless (`core.telegram.org/bots/serverless`)
- Прочитана вся официальная страница Telegram Serverless (и `.md`-версия). Serverless = `tgcloud`, код исполняется
  на инфраструктуре Telegram в V8-изоляте рядом с Bot API и встроенной БД. Предыдущая версия (grammY + Workers/Vercel)
  к этому продукту отношения не имела и переписана.
- Модель проекта: всё в `tgcloud/` — `handlers/<update_type>.js` (message, callback_query, inline_query…), `endpoints/`
  (Mini App, `POST /api/<name>`, `ctx.initData` уже проверен платформой), `lib/` (только тут подпапки), `tasks/`
  (фон, `tasks.enqueue(..., {delay|at})`, до 24 ч, без ретраев), `schema.js` (DDL). Роутинг по типу апдейта — свой файл
  на каждый тип; нет файла — апдейт игнорируется.
- SDK: `import { api, db, fetch, cache, kv, tasks, InputFile, BotApiError, EndpointError, TaskError } from 'sdk'`.
  `api.<method>(params)` отдаёт `result` без обёртки и бросает `BotApiError`; `db` — Drizzle-подобный DSL из `sdk/db`,
  без внешних ключей; `cache`/`kv` — TTL 1–2592000 с, значения до 64 КБ, атомарные `add/incr/compareAndSwap`.
- Деплой: CLI `@tgcloud/cli` (`npm create @tgcloud/bot`, Node 18+), `npx tgcloud login/status/diff/push/migrate/run/pull/
  fetch/reset/webhook/tasks/upgrade`. В рантайме нет npm-пакетов и ФС, сборки нет — только `.js` (поэтому `langs: ["JS"]`).
  Вебхук ставит платформа: `npx tgcloud webhook [sync]` подгоняет `allowed_updates` под задеплоенные handlers.
- Mini App: `tgcloud.jsonc` → `"static": { source, spa, immutable, headers, redirects }`, хостинг на
  `https://app<app_id>.tgcloud.ai/`, вызов бэкенда — `Telegram.WebApp.Serverless.call('name', input, cb)`.
  Конфиг также `schedules` (cron) и `$schema`; скелет проекта кладёт `AGENTS.md` и `docs/tgcloud-sdk.md`.
- Правка: `packages/protocol/configs/archetypes.config.json` — title «Telegram-бот (Telegram Serverless)», summary,
  5 чипов стека (Telegram Serverless (tgcloud) / Модули: handlers/ endpoints/ lib/ tasks/ / npx tgcloud push / migrate / run /
  sdk: api, db, fetch, kv, cache, tasks / SQLite + schema.js (Drizzle-подобный)), `langs: ["JS"]`, `entry: tgcloud/handlers`,
  extraPlaceholder «Например: Mini App (Vite), Telegram Stars, schedules».
- `node scripts/build-extension-protocol.js` → `apps/extension/src/protocol.js` (25069 байт). Мастер и промпты
  проверены: чипы новые, в блоке «Точки входа» — `tgcloud/handlers`.

## Изменённые файлы
- `packages/protocol/configs/archetypes.config.json`, `apps/extension/src/protocol.js` (генерируется), `PROJECT.md`, `.ai/STATE.md`.

## Следующий шаг
- Проверить в браузере: тип проекта «Telegram-бот (Telegram Serverless)» — чипы и подсказка.
- Кандидаты: сверить `tma` (Telegram Mini Apps) и `backend-api` по официальной документации; экспорт проекта (M6).

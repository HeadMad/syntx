# STATE

## Сделано — архетип `tg-bot` переписан под официальный Telegram Serverless (`core.telegram.org/bots/serverless`)
- Прочитана вся официальная страница Telegram Serverless (+ `.md`-версия): Serverless = `tgcloud`, код исполняется
  на инфраструктуре Telegram в V8-изоляте рядом с Bot API и встроенной БД. Прошлая версия (grammY + Workers/Vercel)
  к этому продукту отношения не имела.
- Проект: всё в `tgcloud/` — `handlers/<update_type>.js` (один файл на тип апдейта; нет файла — апдейт игнорируется),
  `endpoints/` (Mini App, `POST /api/<name>`, `ctx.initData` уже проверен платформой), `lib/` (только тут подпапки),
  `tasks/` (`tasks.enqueue(..., {delay|at})`, до 24 ч, без ретраев), `schema.js` (DDL).
- SDK: `import { api, db, fetch, cache, kv, tasks, InputFile, BotApiError, EndpointError, TaskError } from 'sdk'`;
  `api.<method>` отдаёт `result` без обёртки и бросает `BotApiError`; `db` — Drizzle-подобный DSL из `sdk/db`, без
  внешних ключей; `cache`/`kv` — TTL 1–2592000 с, значения до 64 КБ, атомарные `add/incr/compareAndSwap`.
- Деплой: `@tgcloud/cli` (`npm create @tgcloud/bot`, Node 18+), команды `login/status/diff/push/migrate/run/pull/fetch/
  reset/webhook/tasks/upgrade`. В рантайме нет npm-пакетов и ФС, сборки нет — только `.js` (отсюда `langs: ["JS"]`).
  Вебхук ставит платформа: `npx tgcloud webhook [sync]` подгоняет `allowed_updates` под задеплоенные handlers.
- Mini App: `tgcloud.jsonc` → `"static": { source, spa, immutable, headers, redirects }` + `schedules` (cron), хостинг на
  `https://app<app_id>.tgcloud.ai/`, вызов бэкенда — `Telegram.WebApp.Serverless.call('name', input, cb)`.
  Скелет кладёт `AGENTS.md` и `docs/tgcloud-sdk.md`.
- Правка в `packages/protocol/configs/archetypes.config.json`: title «Telegram-бот (Telegram Serverless)», summary,
  5 чипов (Telegram Serverless (tgcloud) / Модули: handlers/ endpoints/ lib/ tasks/ / npx tgcloud push / migrate / run /
  sdk: api, db, fetch, kv, cache, tasks / SQLite + schema.js (Drizzle-подобный)), `langs: ["JS"]`,
  `entry: tgcloud/handlers`, extraPlaceholder «Например: Mini App (Vite), Telegram Stars, schedules».
- `apps/extension/src/protocol.js` перегенерирован (25069 байт); мастер и промпты проверены — чипы новые,
  «Точки входа» → `tgcloud/handlers`.

## Изменённые файлы
- `packages/protocol/configs/archetypes.config.json`, `apps/extension/src/protocol.js` (генерируется), `PROJECT.md`, `.ai/STATE.md`.

## Следующий шаг
- Проверить в браузере тип проекта «Telegram-бот (Telegram Serverless)»; сверить `tma` по докам; экспорт проекта (M6).

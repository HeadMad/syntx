# STATE

## Сделано — архетип `tg-bot` переписан по официальной документации Telegram и grammY
- Проверено по докам: `setWebhook` — только HTTPS (порты 443, а также 80/88/8443), `secret_token` (1–256 символов
  `A-Za-z0-9_-`) приходит заголовком `X-Telegram-Bot-Api-Secret-Token`, `allowed_updates`, `drop_pending_updates`,
  `max_connections` 1–100 (по умолчанию 40), самоподписанный сертификат — параметром `certificate`; webhook и
  `getUpdates` взаимоисключающие.
- Webhook: ответ 200 нужен сразу, иначе Telegram переотправит апдейт и будет дубль обработки — тяжёлое в очередь
  (grammY Deployment Checklist: не держать долгие операции в middleware, ставить `bot.init()` на serverless/autoscale).
- `tg-bot` в `packages/protocol/configs/archetypes.config.json`: title "Telegram-бот (Serverless / Webhook)",
  summary про Bot API/setWebhook/secret_token/200 и grammY+Hono на Workers/Vercel/Deno Deploy; stack:
  `grammY`, `Hono`, `Cloudflare Workers / Vercel / Deno Deploy`, `setWebhook + secret_token`, `KV / D1 / Postgres`;
  extraPlaceholder: `Cloudflare D1, Upstash Redis, Telegram Stars`.
- Причина правки: на edge/serverless нет файловой SQLite («SQLite рядом» — это VPS+long polling), и «без фреймворка»
  неверно: grammY есть в официальном списке библиотек Bot API (`core.telegram.org/bots/samples`), у него
  `webhookCallback` с адаптерами cloudflare/hono/std(Deno Deploy, Vercel Edge)/bun/sveltekit/aws.
- `node scripts/build-extension-protocol.js` перегенерировал `apps/extension/src/protocol.js` (25032 байта).
  PWA и мастер расширения читают конфиг динамически — кода менять не пришлось.

## Изменённые файлы
- `packages/protocol/configs/archetypes.config.json`, `apps/extension/src/protocol.js` (генерируется), `PROJECT.md`, `.ai/STATE.md`.

## Следующий шаг
- Проверить в браузере мастер: тип «Telegram-бот (Serverless / Webhook)» — чипы стека и подсказка должны быть новыми.
- Кандидаты: аналогичная сверка `tma` (Telegram Mini Apps) и `backend-api` по докам; экспорт проекта (M6).

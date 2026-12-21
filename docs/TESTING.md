# Тестирование

## Что проверяем

- Структуру модулей: `npm run ai:sync` — у каждого модуля `index.js` и `*.schema.json`, иначе код 1.
- Типы и разметку Svelte: `npm run check` (svelte-check) — 0 ошибок, 0 предупреждений.
- Сборку под Pages: `BASE_PATH=/syntx-workflow npm run build`.
- Логику рендера промпта — прогоном `renderPrompt`/`unfilledKeys`/`patScopes` на 3 сценариях (дефолт Pages, VPS, Vercel+Secrets) через `node --input-type=module`.
- Синхронность `prompts/initial.md` и мастер-шаблона — `cmp -s prompts/initial.md constructor/src/lib/js/promptTemplate/promptTemplate.md`.

## Что не тестируем

- Вёрстку и пиксельные отступы.
- `ui`-примитивы без логики.
- Расширение (`extension/`) автотестами — только ручной smoke: загрузить unpacked, «разрешить здесь», включить.

## Чем

- Сейчас: `svelte-check`, `ai:sync`, node-скрипты-проверки.
- Дальше (M4 роадмапа): автотест синхронности шаблона и `ai:sync` в CI; при желании — Vitest на слой `js`.

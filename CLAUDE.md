# CLAUDE.md — протокол работы агента

> Входная точка для любого ИИ-агента в репозитории. Читай целиком в начале каждой сессии.

## 0. Старт сессии (четыре файла, не больше)

1. `PROJECT.md` — видение, инварианты, роадмап, журнал решений.
2. `.ai/STATE.md` — что сделано в прошлой задаче и какой следующий шаг.
3. `.ai/MAP.md` — карта модулей по слоям (из `*.schema.json`).
4. `CLAUDE.md` (этот файл).

Дальше открывай только те файлы, которые правишь в этой задаче.

## 1. Экономия контекста (критично)

- Не запускать `find`, `ls -R`, не читать `node_modules/`, `.svelte-kit/`, `build/`, `.git/`, lock-файлы.
- Контрактный подход: соседние модули понимать по `*.schema.json`, а не по исходникам.
- Исходник открывать только для 1–3 файлов, которые правишь сейчас.
- Логи обрезать: `pnpm --filter pwa check | tail -n 20`.

## 2. Структура монорепозитория

- `packages/protocol/` — декларативное ядро: `configs/` (archetypes, models, skills, rules, forms) и `compiler/buildPrompts.js` (чистые функции сборки промптов и Re-auth).
- `apps/pwa/` — SvelteKit 5 + `@sveltejs/adapter-static`, офлайн-PWA. Слои: `src/lib/{js,state,ui,features,widgets}` + `src/routes/`.
- `apps/extension/` — заглушка под будущее браузерное расширение.
- `scripts/ai-sync.js` — валидатор модулей и генератор `.ai/MAP.md`.
- `.github/workflows/deploy-pages.yml` — сборка `apps/pwa` и деплой на GitHub Pages.

## 3. Атомарная архитектура (HeadMad)

- Зависимости строго вниз: `routes → widgets → features → ui → state → js`. Соседи по слою друг друга не импортируют.
- Каждый модуль — папка из 3 файлов: реализация (`.svelte` / `.svelte.js` / `.js`), `<Name>.schema.json`, `index.js` (единственный реэкспорт).
- Импорт только по алиасу `$lib/...` и только через barrel `index.js` нижнего слоя.
- Слоя `pages/` и папки `svelte/` нет: `+page.svelte` собирает экран из `widgets` и `features`.
- Слой `js` — чистые функции и данные, без Svelte и DOM. Единственный мост к протоколу — `js/protocolAdapter`.
- Меняешь публичный API — обнови `*.schema.json` в том же коммите.

## 4. Правила стека

- Только руны Svelte 5: `$state`, `$derived`, `$effect`, `$props()`, `$bindable()`. Никакого `export let`, `$:`, `createEventDispatcher`, `class:`-директив и `{@const}`.
- Списки и опции — только из `packages/protocol/configs` (через `js/protocolAdapter`), без хардкода в компонентах.
- Стили — в `<style>` модуля; цвета/отступы/радиусы — токены из `src/app.css`.
- Состояние — классы в `state/*.svelte.js`; персист — через `js/storage` (localStorage). Ключи: `syntx-toolkit.projects.v1`, `syntx-toolkit.custom.v1`, `syntx-toolkit.ui.v1`.
- Шаринг — `#cfg=<base64url JSON>` (`js/shareConfig`); PAT по умолчанию вырезан.
- PWA: `src/service-worker.js` (precache сборки), `static/manifest.webmanifest`, иконки в `static/icons/`.

## 5. Секреты и GitHub

- Токен — только в `.env` (в `.gitignore`) и в песочнице в `/tmp/.gh_token` (chmod 600). Никогда не коммитить и не печатать в чат.
- Пуш: `source .env` и одноразовый `git -c http.extraheader="Authorization: Basic $(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)" push`.
- Деплой на Pages запускается сам после пуша в `main`; `BASE_PATH` пустой, пока есть `apps/pwa/static/CNAME` (домен `syntx.headmad.ru`).

## 6. Завершение задачи

1. `pnpm ai:sync && pnpm --filter pwa check | tail -n 20 && pnpm --filter pwa build | tail -n 10`
2. `git status`: `.env` не в индексе, лишних файлов нет.
3. Обнови `.ai/STATE.md` (≤ 25 строк: сделано, файлы, проверка, следующий шаг).
4. Коммит (Conventional Commits) и пуш в `main`. Отчёт: что сделано, хеш коммита, фраза «Контекст зафиксирован в `.ai/STATE.md`, можно открыть новый чат».

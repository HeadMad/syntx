# PROJECT — Syntx AI Toolkit

## Видение

Монорепозиторий инструментов для работы с промптами Syntx AI. Ядро — `packages/protocol`: декларативные JSON-конфиги (архетипы проектов, модели и роли, навыки, пакеты правил, схема форм) и компилятор промптов. Клиент — офлайн-PWA `apps/pwa`: мастер проекта и генератор трёх промптов (стартовый, системный общий, системный для модели) с лимитом 4000 символов, блоком Re-auth и шарингом через `#cfg=…`. Браузерное расширение `apps/extension` отложено до следующего этапа.

## Инварианты

- Монорепозиторий на pnpm (`pnpm-workspace.yaml`: `apps/*`, `packages/*`).
- Слои PWA: `routes → widgets → features → ui → state → js`; `src/lib/` строго 5 слоёв, без папки `svelte/` и слоя `pages/`.
- Каждый модуль — папка из 3 файлов (реализация, `*.schema.json`, `index.js`); `pnpm ai:sync` падает при нарушении.
- Никакого хардкода списков в компонентах: архетипы, модели, роли, навыки, правила и поля форм — только из `packages/protocol/configs`.
- Промпты собираются чистыми функциями `packages/protocol/compiler/buildPrompts.js`; единственный мост — `apps/pwa/src/lib/js/protocolAdapter`.
- Лимит системного промпта — 4000 символов; порог жёлтой зоны — 3400.
- Хранилище: `localStorage` (`syntx-toolkit.projects.v1`, `syntx-toolkit.custom.v1`, `syntx-toolkit.ui.v1`); шаринг — `#cfg=<base64url JSON>`.
- Стек: SvelteKit 2 + Svelte 5 (руны) + Vite 6, `@sveltejs/adapter-static` (`fallback: '404.html'`), PWA на своём service worker.
- Деплой: GitHub Pages, `static/CNAME` = `syntx.headmad.ru`; при отсутствии CNAME — `BASE_PATH=/<repo>`.
- Секреты — только в `.env` (в `.gitignore`) и `/tmp/.gh_token` (chmod 600).

## Роадмап

- [x] M0. Каркас монорепозитория (pnpm workspaces, workflow Pages, ai-sync)
- [x] M1. Ядро `packages/protocol`: 5 конфигов + компилятор промптов и Re-auth
- [x] M2. PWA-каркас: SvelteKit 5, adapter-static, manifest, service worker
- [x] M3. Мастер проекта: шаги 0–2, `⚙️`-стек, режим Простой/Профи
- [x] M4. Генератор промптов: 3 вкладки, счётчик 4000, Re-auth, шаринг `#cfg=`
- [x] M5. `apps/extension`: расширение на общих формах и конфигах протокола
- [ ] M6. Экспорт проекта в ZIP (README, `.ai/`, `ai-sync`) без сервера
- [ ] M7. Импорт существующего репозитория по ссылке GitHub (read-only метаданные)

## Журнал решений

- 2026-12-28 | Стандартный набор селекторов Syntx для всех проектов | `apps/extension/src/selectors.js` (`DEFAULT_SELECTORS`): input `textarea[data-cy=chat-input-prompt]`, send `button.send-actions__send[data-cy=chat-input-send-btn]`, canvas `.chat-content__wrapper`, user `.chat-message[data-is-bot="false"]`, assistant `.chat-message[data-is-bot="true"]`, model `[data-cy=model-select-value]`, modelOption `button.model-select__item`. `normalizeSelectors` и `resolveBinding` в `background.js` подставляют стандарт вместо пустого поля (content script всегда получает готовые значения); новый биндинг создаётся через `defaultSelectors()`, во вкладке «Селекторы» пустое поле показывает стандарт. Переписывается на конкретный проект, очистка поля = возврат к стандарту — `SELECTORS.md` §2.4.
- 2026-12-28 | Окно расширения привязано к странице | `layout.page` + `panelVisibleOn()` в `background.js`: если у проектов есть привязки, окно на странице рисуется только на привязанной странице (или на той, где его открыли вручную из иконки); без привязок — как раньше, везде. Закрытие окна и смена страницы сбрасывают `page`.
- 2026-12-24 | Монорепозиторий `syntx-toolkit` | ядро отделено от клиента: расширение и PWA переиспользуют одни конфиги.
- 2026-12-24 | 5 слоёв без `svelte/` и `pages/` | `+page.svelte` собирает экран из `widgets` и `features`, лишний слой не нужен.
- 2026-12-24 | Свои роли и навыки — в localStorage, не в протоколе | протокол остаётся декларативным и версионируемым.
- 2026-12-24 | Шаринг через `#cfg=` без сервера | ссылка мгновенно открывает проект на другом устройстве; PAT по умолчанию вырезан.
- 2026-12-24 | `allowBuilds: esbuild` в `pnpm-workspace.yaml` | pnpm 12 требует явного разрешения build-скриптов.
- 2026-12-24 | Протокол `syntx` v2: три режима (`flow`/`plan`/`debug`) + `prompt`/`prune`/`compact` | у модели нет вызова функций, поэтому единственный канал — блок ```syntx``` в конце ответа; конверт `<syntx-context>` несёт план, состояние и ошибки — см. `apps/extension/docs/PROTOCOL.md`.
- 2026-12-24 | Отладка селекторов — отдельный run в отдельном чате | сокращённая карта страницы ≤ 8 КБ и `inspect`/`probe`/`bind` вместо портящего рабочую переписку HTML.

- 2026-12-24 | Блок команд — `<<<syntx … >>>`, а не код-фенс | полотно рендерит markdown: фенс превращается в `<pre>` и сливается с кодом ответа; `<<<` переживает любой рендерер и ищется регексом (старые формы тоже читаем).

- 2026-12-24 | Наборы селекторов — отдельные сущности, набор назначает проект | не привязка к странице, а библиотека: `project.selectorSet`; поля гибкие (add/remove), встроенные и свои; настройка — мастером «Тестовый чат» (ИИ просит `markup`/`probe`/`bind`/`ask`, расширение отвечает разметкой в тот же чат) — `apps/extension/docs/SELECTORS.md`.
- 2026-12-28 | `tg-bot` переписан под Telegram Serverless (`core.telegram.org/bots/serverless`) | Официальный Serverless — это `tgcloud`: JS-модули в `tgcloud/` (`handlers/` по типу апдейта, `endpoints/` для Mini App, `lib/`, `tasks/`, `schema.js`), деплой `npx tgcloud push` + `npx tgcloud migrate`, встроенные SQLite-БД (`db`, Drizzle-подобный DSL), Bot API (`api`), `fetch`, `kv`/`cache`, очередь задач и `schedules` в `tgcloud.jsonc`, хостинг фронта Mini App на `app<id>.tgcloud.ai` и `Telegram.WebApp.Serverless.call`. Никаких npm-пакетов и ФС в рантайме, вебхук ставит платформа (`npx tgcloud webhook sync`), TS-сборки нет — только `.js`. В архетипе: title «Telegram-бот (Telegram Serverless)», 5 чипов стека, `langs: ["JS"]`, `entry: tgcloud/handlers`.
- 2026-12-28 | Архетип `tg-bot` приведён к официальной документации | В `packages/protocol/configs/archetypes.config.json` у «Telegram-бот (Serverless / Webhook)» переписаны summary/stack/extraPlaceholder: вместо «Bun/Node, без фреймворка, SQLite/Supabase» — grammY + Hono (адаптеры `webhookCallback`: cloudflare/hono/std/bun) на Cloudflare Workers / Vercel / Deno Deploy, `setWebhook` + `secret_token` (`X-Telegram-Bot-Api-Secret-Token`), состояние в KV / D1 / Postgres; в `ext:sync` ушло в `apps/extension/src/protocol.js`.
- 2026-12-28 | Полный цикл проекта в расширении | Мастер (формат → модули/стек → архитектура/память/GitHub) и генератор четырёх промптов внутри `apps/extension`, мост `scripts/build-extension-protocol.js` → `src/protocol.js`, применение промптов на странице (`prompt:apply` → `content:apply-prompt`); manifest 0.5.0 — `PROJECT.md`, `apps/extension/docs/PROTOCOL.md` §2.6.
- 2026-12-28 | Стоп-кнопка и готовность ввода | `button.send-actions__stop[data-cy=chat-input-stop-btn]` видна только во время генерации; `send` в это время скрыт. Готовность ввода = stop отсутствует и `send` `aria-disabled=false`; дубль-признак — `.bot-text-message[processing=false]` — `SELECTORS.md` §2.3, `PROTOCOL.md` §2.3.
- 2026-12-28 | Пресеты моделей Claude | `.el-popper.model-select-popper` (fixed, телепорт) → `.model-select__list[data-cy=model-select-list]` → `button.model-select__item[data-cy=model-select-item-<слаг>]`, выбранная `--selected`, бесплатная `[data-cy=model-free]`; 15 пресетов Claude, по умолчанию `claude-haiku-5-5`; матч по `by:"text"` с `{{model}}` — `SELECTORS.md` §2.1–2.2, `PROTOCOL.md` §2.3.
- 2026-12-28 | Разметка поповера моделей, чипов, чата и сайдбара | семейство — `li.el-select-dropdown__item[role=option]` с `data-cy=ai-claude\|ai-chatgpt\|…` (поповер `.el-popper.model-dropdown-popper` телепорт в body, закрытый `display:none`); чип — `is-active`; настройки бывают сайдбаром `.settings-layout` (карточки свёрнуты, композер внутри) и модалкой `.settings-dialog`; «Подтвердить» не обязателен — выбор применяется сразу; чат: `.chat-message[data-is-bot]`, `[data-cy=bot-message-text]`, `processing="false"` = конец генерации — `apps/extension/docs/SELECTORS.md` §2.2–2.3, `PROTOCOL.md` §2.3.
- 2026-12-24 | Реальные селекторы Syntx по снятой разметке настроек | модель — Element Plus `el-select` (`[data-cy=ai-select-dialog-dropdown-menu] .el-select__wrapper`, опции `.el-select-dropdown__item` в телепортированном поповере) + кастомный `[data-cy=model-select-value]`; тумблеры — `el-switch` (`aria-checked` на `input.el-switch__input`, `click` по обёртке); промпт — `[data-cy=system-prompt-text-input]`, «Общий/Для модели» — `[data-cy=general-or-model-switch]`; `root: .settings-dialog`, `kind: chip` для чипов фильтра — `apps/extension/docs/SELECTORS.md` §2.2.
- 2026-12-24 | Кастомные контролы — `kind: select` (каскад уровней), `toggle`, `tabs` | «Выбор модели» в Syntx — не `<select>`, а два дропдауна (семейство `Claude` → пресет `Claude Haiku 5.5`); опции ищутся `attr` → `template` → `text` → `contains`, потом `current`; тумблеры «Возможности»/«Инструменты» — `toggle` по `aria-checked`; `probe mode:"options"` отдаёт реальные подписи опций — `apps/extension/docs/SELECTORS.md` §2.1.
- 2026-12-24 | Синк наборов селекторов через репо по PAT | локально всегда; синк — по кнопке (`sets/<id>.json` + `index.json`), токен только в `chrome.storage.local` и только в background — см. `apps/extension/docs/SELECTORS.md`.
## Протокол команд агента

`packages/protocol/configs/commands.config.json` + `compiler/buildCommands.js`: блок ```syntx``` в конце ответа модели (next, queue, wait, set, open, notify, stop) встроен в системный и стартовый промпты. Расширение `apps/extension` (MV3, без сборки) разбирает блок, привязывает проект к страницам чата и крутит бесконечный цикл задач. Спецификация следующей версии — `apps/extension/docs/PROTOCOL.md` (v2: режимы `flow`/`plan`/`debug`, библиотека промптов, `prune`/`compact`).

## Расширение (apps/extension, 0.3)

- Единое отображение — плавающее окно (ифрейм) прямо на странице (`content.js`); popup и Side Panel удалены, клик по иконке расширения открывает/скрывает окно.
- Окно: перетаскивается за шапку, размер — курсором за 8 граней/углов, у левого/правого края прилипает на всю высоту (как в Windows); геометрия в `settings.layout = {x, y, width, height, snapped, panelOpen}`.
- Интерфейс: список проектов, проект, настройки (селекторы · нейросети · промпты · переписка · оркестратор).
- Шапка: кнопка настроек + меню (⋮): подсказка о перетаскивании/прилипании и переключение темы.
- Иконки — локальный шрифт Material Symbols Outlined (`src/fonts/material-symbols-outlined.woff2`), без эмодзи.
- Пикер элементов: подключается к вкладке, подсвечивает элемент аутлайном по ховеру, по клику пишет CSS-селектор в поле (input/send/canvas/user/assistant/model/modelOption).
- Контроль переписки: подсчёт и удаление из DOM ранних сообщений (оставить последние N).
- Модели и промпты: каталог из `packages/protocol/configs/models.config.json` (копия `src/catalog.json`), роли, функции, temperature, системные промпты (общий + словарь функций + на модель).
- **Полный цикл в расширении (0.5):** мастер проекта (`src/app/wizard.js`: формат, модули и стек, архитектура/память/GitHub), генератор промптов (`src/app/prompts.js`: стартовый, системный общий, системный для модели, Re-auth, лимит 4000), применение на странице через content script (`content:apply-prompt`: стартовый — в поле ввода чата, системный — в `[data-cy=system-prompt-text-input]` с автоподстановкой тумблера и режима «Общий/Для модели»). PWA остаётся упрощённой альтернативой.
- Мост к протоколу: `scripts/build-extension-protocol.js` вшивает `packages/protocol` (compiler + configs) в `apps/extension/src/protocol.js` (у расширения нет сборщика); руками файл не правится, запуск `pnpm ext:sync`. Обёртка — `apps/extension/src/app/protocol.js` (аналог protocolAdapter).
- Оркестратор: режимы single / router / orchestrator; команда `next{task, assign, role}` переключает модель на странице (селекторы model/modelOption) и добавляет роль в текст задачи.

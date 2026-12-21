# Syntx Start Prompt

Генератор промптов для работы с ИИ: **стартовый промпт** для агента-разработчика и **системный промпт** для модели. Собираешь поля → получаешь готовый markdown → сохраняешь конфигурацию как **сет**.

- 🌐 Домен: <https://syntx.headmad.ru>
- 📦 Репозиторий: <https://github.com/HeadMad/syntx-start-prompt>
- 📱 PWA: ставится на рабочий стол, работает офлайн
- 🗄️ Данные: IndexedDB браузера (без сервера, ничего не уходит наружу)

## Что умеет

**Два генератора во вкладках**

| Вкладка | Что собирает | Особенности |
|---------|--------------|-------------|
| Стартовый промпт | большой бриф для агента: слои, `.ai/`, протокол, деплой | селекты стека/сборки/деплоя, поля доступа к GitHub и VPS (появляются по условию), подсказки по правам PAT |
| Системный промпт | system prompt для модели: роль, цель, тон, формат, правила, запреты, контекст, примеры | блок примеров включается, только если поле заполнено |

**Сеты**

- «Сохранить сет» — конфигурация полей складывается в IndexedDB под именем; список сетов разделён по виду промпта.
- Загрузка по клику, дублирование, удаление, индикатор «не сохранено».
- Экспорт всех сетов в JSON и импорт обратно.
- Черновик обеих вкладок и последний открытый сет запоминаются между перезагрузками.

**PWA**

- `manifest.webmanifest` (standalone, иконки 192/512 + maskable), `apple-touch-icon`, `theme-color`.
- Service worker: навигация — network-first с офлайн-фолбэком, статика — cache-first.
- Проверка: DevTools → Application → Manifest / Service Workers.

**Условные поля и блоки**

- `DEPLOY` по умолчанию — `GitHub Pages (static)`; при `VPS (…)` появляются хост, пользователь, порт, каталог, способ входа и отдельный блок промпта про VPS вместо Pages.
- В шаблоне: `{{#if DEPLOY_VPS}}…{{/if}}`, `DEPLOY_PAGES`, `DEPLOY_HOSTED`, `MODEL_EXAMPLES`.
- Права PAT пересчитываются от опций: Contents + Metadata всегда, Pages + Workflows для Pages, Secrets для Secrets-режима, Administration (опц.) для приватного репо.

## Структура

```
.
├── src/
│   ├── app.css, app.html          токены и разметка документа (manifest, theme-color)
│   ├── lib/
│   │   ├── js/                    чистые модули, без Svelte и DOM
│   │   │   ├── startFields/       поля стартового промпта
│   │   │   ├── systemFields/      поля системного промпта
│   │   │   ├── fieldVisibility/   visibleIf: equals / startsWith / includes
│   │   │   ├── renderPrompt/      условные блоки + подстановка {{KEY}}
│   │   │   ├── patScopes/         права fine-grained PAT по опциям
│   │   │   ├── templates/         start.md + system.md (мастер-шаблоны)
│   │   │   ├── idb/               промис-обёртка IndexedDB
│   │   │   ├── setFactory/        createSet / patchSet / normalizeSet
│   │   │   └── slugify/           имя файла из строки
│   │   └── svelte/
│   │       ├── state/             generatorState (руны): значения, сеты, черновик
│   │       ├── ui/                UiButton, UiCard, UiField, UiInput, UiSelect, UiTabs, UiTextarea
│   │       ├── features/          PromptForm, AccessHints, PromptPreview, SetsPanel
│   │       ├── widgets/           GeneratorHeader, GeneratorWorkspace
│   │       └── pages/             GeneratorPage
│   └── routes/                    +layout (SW), +page → <GeneratorPage />
├── static/                        CNAME, manifest.webmanifest, sw.js, icons/, favicon.svg
├── scripts/ai-sync.mjs            .ai/MAP.md + валидация модулей (index.js + schema)
├── .ai/                           STATE.md, MAP.md, README.md
├── docs/                          ARCHITECTURE, CONTRIBUTING, DATA, STYLING, TESTING
├── .github/workflows/pages.yml    ai:sync → check → build → deploy Pages
├── CLAUDE.md                      протокол агента
└── PROJECT.md                     видение, инварианты, роадмап, журнал
```

## Команды

```bash
npm install
npm run dev        # http://localhost:5173
npm run check      # svelte-check: 0 ошибок / 0 предупреждений
npm run build      # статика в build/
npm run preview    # проверка собранной статики
npm run ai:sync    # .ai/MAP.md + валидация структуры модулей
```

## Деплой и домен

- Push в `main` → GitHub Actions: `ai:sync`, `check`, `build`, `deploy-pages`.
- `static/CNAME` = `syntx.headmad.ru`; в настройках репозитория Pages → custom domain.
- DNS: `CNAME syntx → headmad.github.io` (уже настроено), затем включить Enforce HTTPS в Settings → Pages.

## Правила репозитория

- Слои: `js → state → ui → features → widgets → pages → routes`, только вниз, только через `index.js`.
- Модуль = папка + реализация + `<Name>.schema.json` + `index.js`; `npm run ai:sync` ловит нарушения.
- Меняешь публичный API — обнови схему в том же коммите.
- Память обновляется вместе с кодом: `.ai/STATE.md` (≤ 25 строк), `PROJECT.md` (роадмап/журнал).
- Секреты — только в `.env` (в `.gitignore`), в репозитории — `.env.example`.

## Лицензия

MIT

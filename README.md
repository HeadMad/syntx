# Syntx Workflow

Инфраструктура рабочего процесса для разработки с ИИ-агентом:

- 🧠 **Вторая память** в репозитории (`.ai/STATE.md`, `.ai/MAP.md`) + протокол агента (`CLAUDE.md`)
- 🧩 **Конструктор стартового промпта** — SvelteKit 5 → GitHub Pages: <https://headmad.github.io/syntx-workflow/>
- 📦 **Шаблон проекта** для нового репозитория: [`template/`](./template)
- 🔁 **Расширение автопродолжения чата**: [`extension/`](./extension)
- 📝 **Промпты**: `prompts/initial.md` (собирается конструктором), `prompts/continue.md`, `prompts/README.md`

## Структура

```
.
├── constructor/                 SvelteKit 2 + Svelte 5 (runes) + adapter-static → GitHub Pages
│   └── src/lib/
│       ├── js/                  чистые модули: fieldCatalog, renderPrompt, patScopes, promptTemplate, slugify
│       └── svelte/
│           ├── state/           constructorState (руны + localStorage)
│           ├── ui/              UiButton, UiCard, UiField, UiInput, UiSelect, UiTextarea
│           ├── features/        PromptForm, AccessHints, PromptPreview
│           ├── widgets/         ConstructorHeader, ConstructorWorkspace
│           └── pages/           ConstructorPage
├── extension/                   Chrome MV3: content.js, popup, manifest
├── template/                    шаблон проекта: .ai/, CLAUDE.md, PROJECT.md, docs/, scripts/ai-sync.mjs
├── prompts/                     initial.md, continue.md, README.md
├── scripts/ai-sync.mjs          генерирует .ai/MAP.md, валидирует модули (index.js + schema)
├── .ai/                         STATE.md, MAP.md, README.md
├── docs/                        ARCHITECTURE, CONTRIBUTING, DATA, STYLING, TESTING
├── .github/workflows/pages.yml  деплой конструктора на GitHub Pages
├── CLAUDE.md                    протокол агента для этого репозитория
├── PROJECT.md                   видение, инварианты, роадмап, журнал решений
└── .env.example                 какие переменные нужны локально (токен — только в .env, он в .gitignore)
```

## Конструктор промпта

Форма из 8 селектов и 12 текстовых полей → готовый markdown с кнопками «Скопировать» и «Скачать .md».

- **Условные поля.** Деплой по умолчанию — GitHub Pages. При выборе `VPS (…)` появляются поля доступа: хост, пользователь, порт, каталог, способ входа (`SSH-ключ` / `Пароль`); в промпт уходит отдельный блок про VPS вместо блока про Pages.
- **Доступ к GitHub.** Поля: репозиторий, владелец, имя переменной с токеном, способ доступа (`PAT в .env`, `PAT в Secrets GitHub Actions`, `PAT на сессию`).
- **Подсказки по правам PAT.** Панель «Права PAT» пересчитывается под настройки: всегда `Contents: Read and write` + `Metadata: Read`; `Pages` и `Workflows` — при деплое на Pages; `Secrets` — при способе через Secrets; `Administration: Read` — для приватного репозитория (опционально). Эти же права попадают в текст промпта.
- **Условные блоки шаблона**: `{{#if DEPLOY_VPS}}…{{/if}}`, `DEPLOY_PAGES`, `DEPLOY_HOSTED`, `GITHUB_PRIVATE`.
- Значения формы хранятся в `localStorage` (`syntx-workflow.constructor.v2`).

## Расширение Auto-Relay

`chrome://extensions` → режим разработчика → «Загрузить распакованное расширение» → папка `extension`.
Открыть чат → иконка расширения → «разрешить здесь» → вставить в поле продолжения `prompts/continue.md` → включить.

Останавливается сама: лимит итераций (40), стоп-слова `STOP_HUMAN` / `РАБОТА ЗАВЕРШЕНА`, ручное выключение. Подробности — в [`extension/README.md`](./extension/README.md).

## Как начать новый проект

```bash
npx degit HeadMad/syntx-workflow/template my-project
cd my-project && git init -b main
```

Заполнить `.env` по `.env.example`, собрать промпт в конструкторе и вставить в чат. Дальше каждая сессия — с `prompts/continue.md`.

## Команды

```bash
npm run ai:sync              # .ai/MAP.md + валидация модулей
npm run install:constructor  # зависимости конструктора
npm run check                # svelte-check (0 ошибок, 0 предупреждений)
npm run build                # сборка конструктора (для Pages: BASE_PATH=/syntx-workflow)
npm run dev                  # дев-сервер конструктора
```

## Правила репозитория

- Слои: `js → state → ui → features → widgets → pages → routes`, только вниз, только через `index.js`.
- Модуль = папка + реализация + `<Name>.schema.json` + `index.js`.
- Меняешь API — обнови схему в том же коммите; `npm run ai:sync` ловит расхождения структуры.
- Память обновляется в том же коммите, что и код: `.ai/STATE.md` (≤ 25 строк), `PROJECT.md` (роадмап/журнал).
- Секреты — только в `.env` (в `.gitignore`), в коммитах и промптах токенов нет.

## Безопасность

- `.env` в `.gitignore`; в репозитории только `.env.example`.
- Пуш с токеном из окружения:

  ```bash
  set -a; . ./.env; set +a
  git -c http.extraheader="Authorization: Basic $(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 -w0)" push origin main
  ```

- Используй fine-grained PAT на один репозиторий с коротким сроком; права — см. панель в конструкторе.

## Лицензия

MIT

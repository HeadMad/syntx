# Syntx AI Toolkit

Монорепозиторий инструментов для работы с промптами Syntx AI: декларативное ядро конфигов и офлайн-PWA, которая собирает промпты под проект и деплоится на GitHub Pages.

- 🌐 Приложение: <https://syntx.headmad.ru>
- 📦 Репозиторий: <https://github.com/HeadMad/syntx-start-prompt>
- 📱 PWA: ставится на рабочий стол, работает офлайн (service worker кэширует сборку)
- 🗄️ Данные: только браузер (localStorage), ничего не уходит на серверы

## Структура

```
syntx-toolkit/
├── pnpm-workspace.yaml          apps/* + packages/*
├── package.json                 корневые скрипты: dev, build, check, ai:sync
├── .github/workflows/deploy-pages.yml
├── .ai/                         STATE.md (память агента) + MAP.md (генерируется ai:sync)
├── scripts/ai-sync.js           валидатор модулей и генератор MAP.md
├── packages/protocol/           ядро: JSON-конфиги + компилятор промптов
│   ├── configs/                 archetypes, models, skills, rules, forms.schema
│   └── compiler/buildPrompts.js стартовый, системный (общий), системный (для модели), Re-auth
└── apps/
    ├── pwa/                     SvelteKit 5 + adapter-static, 5 слоёв в src/lib
    └── extension/               заглушка под будущее расширение
```

## Что умеет PWA

**Мастер проекта (3 шага)**

1. **Формат** — одиночный проект или монорепозиторий с модулями `apps/…` и `packages/…`.
2. **Тип и стек** — карточки архетипов из `archetypes.config.json` (PWA, Capacitor, TMA, Telegram-бот, API, библиотека/CLI, свой вариант), кнопка `⚙️` раскрывает чипсы технологий, переключатель JS/TS и поле «своя технология».
3. **Архитектура, память и GitHub** — тумблер `HeadMad/atomic-architecture`, пакеты правил (`styles`, `state`, `js`), `.ai/`-память, URL репозитория, ветка, путь к токену (`/tmp/.gh_token`) и PAT (хранится только в браузере).

**Генератор промптов (проект)**

| Вкладка | Что собирает |
|---------|--------------|
| Стартовый промпт | сценарий (развёртывание / фича / багфикс / эстафета), задача, точка входа, навыки, пакеты правил + плашка «какую модель и тумблеры включить» |
| Системный (Общий) | стек, слои, `.ai/`, где искать `/tmp/.gh_token`, запреты, лимит `N / 4 000` |
| Системный (Для модели) | модель из `models.config.json`, роль (или своя), активные навыки, лимит `N / 4 000` |

- **Счётчик символов** — зелёный `< 3400`, жёлтый `3400–4000`, красный `> 4000` с подсказкой, что сжать.
- **Re-auth** — карточка «Скопировать доступ для песочницы»: `echo PAT > /tmp/.gh_token`, клон, checkout, продолжение с `.ai/STATE.md`.
- **Поделиться ссылкой** — конфиг проекта кодируется в `#cfg=…` (base64url JSON); PAT по умолчанию вырезан, есть чекбокс «включить PAT».
- **Режим `Простой / Профи`** — переключатель в шапке; в простом режиме шаг 2 мастера свёрнут до минимума.

## Ядро `packages/protocol`

- `archetypes.config.json` — 7 архетипов с дефолтным стеком.
- `models.config.json` — Claude Haiku 5.5, Claude Haiku 4.5, Gemini Flash Lite 3.5 с рекомендуемыми ролями и тумблерами + базовые роли `architect`, `coder`, `reviewer`, `analyst`.
- `skills.config.json` — навыки-выжимки: `PonyTail`, `schema-first`, `context-diet`, `svelte5-runes`, `ui-a11y`, `git-conventional`.
- `rules.config.json` — модульные пакеты `core`, `styles`, `state`, `js`.
- `forms.schema.json` — поля и видимость по режимам `simple` / `pro` (`visibleIf`).
- `compiler/buildPrompts.js` — чистые функции: `buildStartPrompt`, `buildSystemCommon`, `buildSystemModel`, `buildReauthSnippet`, `charCount`, `limitStatus`, `shrinkHint`.

## Команды

```bash
pnpm install        # зависимости (нужен pnpm; allowBuilds: esbuild в pnpm-workspace.yaml)
pnpm dev            # разработка apps/pwa
pnpm build          # сборка apps/pwa в apps/pwa/build
pnpm check          # svelte-check (0 ошибок — норма)
pnpm ai:sync        # валидация модулей + генерация .ai/MAP.md
```

## Деплой

Push в `main` → GitHub Actions (`.github/workflows/deploy-pages.yml`): `pnpm install --frozen-lockfile` → `ai:sync` → `check` → `build` → `upload-pages-artifact@v3` → `deploy-pages@v4`. Пока в `apps/pwa/static` лежит `CNAME`, `BASE_PATH` пустой (сайт в корне домена); без CNAME workflow сам подставит `/<repo>`.

Архитектура и правила слоёв: `docs/ARCHITECTURE.md`, `CLAUDE.md`.

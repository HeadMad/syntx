# Syntx Start Prompt

Офлайн-приложение в браузере для работы с промптами ИИ: **проекты → промпты → навыки**. В проекте живут стартовые промпты (большой бриф для агента) и системные промпты (роль и правила для модели); к любому промпту подключаются навыки (skills), которые попадают в текст краткой выжимкой.

- 🌐 Домен: <https://syntx.headmad.ru>
- 📦 Репозиторий: <https://github.com/HeadMad/syntx-start-prompt>
- 📱 PWA: ставится на рабочий стол, работает офлайн
- 🗄️ Данные: IndexedDB браузера (без сервера, ничего не уходит наружу)

## Экраны

| Экран | Что там |
|-------|---------|
| Главная | Список проектов, «+ Добавить проект», дублирование, удаление, экспорт/импорт JSON |
| Проект | Список промптов с пометкой типа (Стартовый / Системный), «+ Добавить промпт» → название + тип |
| Промпт | Форма по типу, выбор навыков, готовый текст с копированием и скачиванием `.md` |

## Промпты

**Стартовый** — собирается из полей: проект, стек, сборка, хранение, язык, деплой, доступ к GitHub и VPS, стиль, доп. требования. Поля зависят от условий (`DEPLOY = VPS` → появляются поля VPS), права PAT пересчитываются от опций. Шаблон — `src/lib/js/templates/start.md`.

**Системный** — базовый промпт (краткое руководство «куда входить и что смотреть») + textarea основного текста. **Лимит — 4000 символов вместе с навыками**: счётчик показывает остаток, textarea обрезается под доступный объём, а навык, который не влезает, не добавляется.

Базовые промпты лежат в `src/lib/js/systemPresets/presets.md` (универсальный вход в проект, Claude Haiku 5.5 — Senior SvelteKit, Gemini Flash Lite 3.5 — архитектор, Claude Haiku 4.5 — QA и ревью).

## Навыки

Каталог — `src/lib/js/skills/skills.js`, категории: процесс (`ponytail`, superpowers, `find-skills`, `webapp-testing`…), дизайн (`frontend-design`, `ui-ux-pro-max`, `web-design-guidelines`, `shadcn/ui`, `theme-factory`, `canvas-design`…), фронтенд, документы. В промпт попадают выжимкой:

```md
## Навыки

- **Ponytail** — YAGNI-лестница: минимальный рабочий код, stdlib вместо зависимостей.
```

Свои навыки добавляются в `SkillsPicker` и хранятся в IndexedDB (`skills`).

## Структура

```
src/lib/js/          startFields, fieldVisibility, renderPrompt, patScopes, templates,
                     idb, skills, systemPresets, promptModel, projectModel, slugify
src/lib/svelte/
  state/             generatorState: экраны, проекты, промпты, навыки, автосохранение
  ui/                UiButton, UiCard, UiField, UiInput, UiSelect, UiTextarea, UiBrand
  features/          PromptForm, AccessHints, PromptPreview, SkillsPicker,
                     ProjectList, PromptList, SystemPromptForm
  widgets/           ScreenHeader
  pages/             ProjectsPage, ProjectPage, PromptPage
src/routes/          +layout (SW), +page → выбор страницы по state.view
scripts/ai-sync.mjs  .ai/MAP.md + валидация модулей
```

## Команды

```bash
npm run dev       # разработка
npm run check     # типы и Svelte-диагностика
npm run ai:sync   # карта модулей .ai/MAP.md + валидация
npm run build     # статика в build/
```

Деплой — GitHub Actions на push в `main` (`.github/workflows/pages.yml`), домен из `static/CNAME`. Документация: `docs/ARCHITECTURE.md`, `docs/DATA.md`, `docs/STYLING.md`.

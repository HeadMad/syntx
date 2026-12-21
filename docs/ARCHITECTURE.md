# Архитектура

Слои: `src/lib/js` → `svelte/state` → `svelte/ui` → `svelte/features` → `svelte/widgets` → `svelte/pages` → `src/routes`.

```
src/lib/js/                  чистые функции и данные, без Svelte и DOM
  startFields/               поля стартового промпта: группы, селекты, тексты, дефолты
  fieldVisibility/           visibleIf: equals / startsWith / includes
  renderPrompt/              условные блоки {{#if FLAG}} + подстановка {{KEY}}
  patScopes/                 права fine-grained PAT по опциям формы
  templates/                 start.md — мастер-шаблон стартового промпта
  idb/                       обёртка IndexedDB v2 (projects, skills, meta, sets)
  skills/                    каталог навыков, выжимки, раздел «## Навыки»
  systemPresets/             presets.md — базовые системные промпты
  promptModel/               промпт: фабрика, лимит 4000, compose/fit, миграция полей
  projectModel/              проект: имя + список промптов
  slugify/                   имя файла из строки

src/lib/svelte/state/        generatorState (руны): экраны, проекты, промпты, навыки
src/lib/svelte/ui/           UiButton, UiCard, UiField, UiInput, UiSelect, UiTextarea, UiBrand
src/lib/svelte/features/     PromptForm, AccessHints, PromptPreview, SkillsPicker,
                             ProjectList, PromptList, SystemPromptForm
src/lib/svelte/widgets/      ScreenHeader
src/lib/svelte/pages/        ProjectsPage, ProjectPage, PromptPage
src/routes/                  +layout (SW), +page → выбор страницы по state.view
```

## Правила

- Импорт только вниз и только через barrel `index.js`, по алиасу `$lib/...`.
- Соседи по слою друг друга не импортируют (общий код — в модуль ниже).
- Модули `src/lib/js` могут импортировать друг друга: это чистые функции без Svelte.
- Каждый модуль: папка + реализация + `<Name>.schema.json` + `index.js`; проверяет `npm run ai:sync`.
- `routes/` — тонкий: выбор страницы + `svelte:head`. Без логики.

## Экраны

1. `ProjectsPage` — список проектов, «+ Добавить проект», дублирование/удаление, экспорт/импорт JSON.
2. `ProjectPage` — список промптов проекта с бейджем типа; «+ Добавить промпт» → название + тип (`start`/`system`).
3. `PromptPage` — форма по типу (стартовый: поля + права PAT; системный: базовый промпт + textarea), `SkillsPicker`, `PromptPreview`.

## Промпты

- Стартовый: `templates/start.md`, поля `startFields`, флаги `DEPLOY_PAGES`, `DEPLOY_VPS`, `DEPLOY_HOSTED`, `GITHUB_PRIVATE`, `HAS_SKILLS`.
- Системный: `values = { PRESET, TEXT }`, базовый текст из `systemPresets/presets.md`, лимит 4000 символов вместе с навыками.

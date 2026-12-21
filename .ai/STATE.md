# AI State

## Сделано (последняя задача)

- Экранная модель: главная — список проектов; проект — список промптов; промпт — форма по типу (`kind: start | system`). Тип выбирается при создании промпта, название обязательно, в списке тип помечен бейджем.
- js: новые `skills` (каталог 26 навыков + раздел «## Навыки»), `systemPresets` (4 базовых промпта в `presets.md`), `promptModel` (лимит 4000 вместе с навыками, compose/fit), `projectModel`; удалены `systemFields`, `setFactory`, `templates/system.md`; `idb` → v2 (`projects`, `skills`, `meta`, `sets` для миграции); в `renderPrompt` флаг `HAS_SKILLS` вместо `MODEL_EXAMPLES`.
- Стор `generatorState`: `view` (projects/project/prompt), CRUD проектов и промптов, навыки (встроенные + свои в IndexedDB), базовые промпты, экспорт/импорт JSON, миграция сетов v1 → проекты, автосохранение с дебаунсом 350 мс.
- UI: удалены `UiTabs`, `SetsPanel`, `GeneratorHeader`, `GeneratorWorkspace`, `GeneratorPage`; добавлены `UiBrand`, `ProjectList`, `PromptList`, `SkillsPicker`, `SystemPromptForm`, `ScreenHeader`, страницы `ProjectsPage`, `ProjectPage`, `PromptPage`; `PromptPreview` и `UiSelect`/`UiTextarea` стали универсальными.
- Подводные камни: `commitDraft` из `$effect` только через `setTimeout` (читает `projects` → цикл); `values` системного промпта — `{ PRESET, TEXT }`, лимит считается как `TEXT + skillsSection`.

## Проверка

- `npm run ai:sync` — модули валидны; `npm run check` — 0/0; `npm run build` — ок.

## Следующий шаг

- M5: шаринг проекта ссылкой (`#hash`, сжатый JSON) без сервера.

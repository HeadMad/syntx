# Конструктор промпта (SvelteKit 5 + adapter-static)

Форма → готовый markdown-промпт для ИИ-агента. Деплоится на GitHub Pages: <https://headmad.github.io/syntx-workflow/>

## Запуск

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # svelte-check
npm run build        # статика в build/
BASE_PATH=/syntx-workflow npm run build   # сборка под GitHub Pages
```

## Слои (`src/lib`)

```
js/          fieldCatalog, renderPrompt, patScopes, promptTemplate, slugify — без Svelte
svelte/state/    constructorState — руны + localStorage
svelte/ui/       UiButton, UiCard, UiField, UiInput, UiSelect, UiTextarea
svelte/features/ PromptForm, AccessHints, PromptPreview
svelte/widgets/  ConstructorHeader, ConstructorWorkspace
svelte/pages/    ConstructorPage
routes/          +page.svelte → <ConstructorPage />
```

Правила: импорт только вниз, только через `index.js`, у каждого модуля `*.schema.json`.
Полная карта — `.ai/MAP.md` в корне репозитория (генерируется `npm run ai:sync`).

## Где что менять

| Задача | Файл |
|--------|------|
| Текст промпта | `src/lib/js/promptTemplate/promptTemplate.md` (+ копия в `prompts/initial.md`) |
| Поля формы, дефолты, условия видимости | `src/lib/js/fieldCatalog/fieldCatalog.js` |
| Права PAT | `src/lib/js/patScopes/patScopes.js` |
| Условные блоки шаблона | `src/lib/js/renderPrompt/renderPrompt.js` (`promptFlags`) |
| Стор и localStorage | `src/lib/svelte/state/constructorState/constructorState.svelte.js` |

Добавил `{{KEY}}` в шаблон → добавь поле с тем же `key` в каталог (или вычисляемое значение в сторе), иначе конструктор покажет «Не заполнено: KEY».

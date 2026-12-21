# Архитектура

Одно приложение — генератор промптов (`SvelteKit 2 + Svelte 5 (runes) + adapter-static`, статика, PWA). Построено по слоистой атомарной архитектуре.

## Что где лежит

```
src/app.css, app.html           токены стилей, разметка документа (manifest, theme-color)
src/lib/js/                     чистые функции и данные, без Svelte и DOM
  startFields/                  поля стартового промпта (селекты, тексты, дефолты)
  systemFields/                 поля системного промпта
  fieldVisibility/              visibleIf: equals / startsWith / includes
  renderPrompt/                 условные блоки {{#if FLAG}} и подстановка {{KEY}}
  patScopes/                    права fine-grained PAT по выбранным опциям
  templates/                    start.md + system.md (мастер-шаблоны с ?raw)
  idb/                          промис-обёртка IndexedDB
  setFactory/                   createSet / patchSet / normalizeSet
  slugify/                      безопасное имя файла
src/lib/svelte/state/           generatorState (руны): значения, сеты, черновик, производные
src/lib/svelte/ui/              UiButton, UiCard, UiField, UiInput, UiSelect, UiTabs, UiTextarea
src/lib/svelte/features/        PromptForm, AccessHints, PromptPreview, SetsPanel
src/lib/svelte/widgets/         GeneratorHeader, GeneratorWorkspace
src/lib/svelte/pages/           GeneratorPage
src/routes/                     +layout (регистрация SW), +page → <GeneratorPage />
static/                         CNAME, manifest.webmanifest, sw.js, icons/, favicon.svg
scripts/ai-sync.mjs             .ai/MAP.md + валидатор модулей
```

## Слои и направление зависимостей

- Разрешено импортировать **только вниз**: `pages → widgets → features → ui → state → js`.
- Запрещено: `js → state`, `ui → features`, любой импорт «вверх», импорт соседа по слою.
- Импорт — только через barrel `index.js` нижнего слоя и по алиасу `$lib/...`.
- `routes/` — тонкий: `<GeneratorPage />` + `svelte:head`. Без логики.
- `js` не импортирует Svelte вообще.

## Анатомия модуля

```
src/lib/svelte/ui/UiField/
├── UiField.svelte            # реализация
├── UiField.schema.json       # контракт: props, imports, description
└── index.js                  # barrel: единственная публичная точка входа
```

Для не-Svelte модулей — `<name>.js` или `<name>.svelte.js` (стор) вместо `.svelte`.

- `description` из схемы — одна фраза, попадает в `.ai/MAP.md`.
- `imports` — от каких модулей зависит (по нему проверяются границы слоёв).
- Схема меняется в том же коммите, что и публичный API.

## Правильно / неправильно

```js
// ❌ ui импортирует фичу (вверх)
import PromptForm from '$lib/svelte/features/PromptForm/index.js';

// ❌ сосед по слою
import UiField from '../UiField/index.js';

// ✅ только вниз и только через barrel
import UiField from '$lib/svelte/ui/UiField/index.js';
```

## Два генератора и условные блоки

- Стартовый промпт: `templates/start.md`, поля `startFields`, флаги `DEPLOY_PAGES`, `DEPLOY_VPS`, `DEPLOY_HOSTED`, `GITHUB_PRIVATE`; права PAT подставляются в `{{GITHUB_PAT_SCOPES}}` / `{{GITHUB_PAT_SHORT}}`.
- Системный промпт: `templates/system.md`, поля `systemFields`, флаг `MODEL_EXAMPLES` (блок примеров скрыт, пока поле пустое).
- Один движок рендера — `renderPrompt`; один стор — `generatorState`; один формат сетов.

## PWA

- `static/manifest.webmanifest`: standalone, start_url `/`, иконки 192/512 и maskable-512.
- `static/sw.js`: навигация — network-first с фолбэком на кеш `/`; статика — cache-first с runtime-кешем; версия кеша в `VERSION` (поднимать при изменении стратегии).
- Регистрация — в `src/routes/+layout.svelte`, только в PROD (`import.meta.env.PROD`).
- `static/CNAME` = `syntx.headmad.ru`: сайт в корне домена, `BASE_PATH` не задаётся.

## Как добавить модуль

1. Папка в нужном слое (`PascalCase` для компонентов, `camelCase` для функций).
2. `<Name>.schema.json` с `description` и `imports`.
3. Реализация.
4. `index.js` с реэкспортом.
5. `npm run ai:sync` — проверит структуру и обновит `.ai/MAP.md`.

Ориентиры: FSD <https://feature-sliced.design/>, Atomic Design <https://atomicdesign.bradfrost.com/>, Bulletproof React <https://github.com/alan2207/bulletproof-react>.

# Архитектура

Репозиторий — инфраструктура рабочего процесса. Приложение в нём одно — конструктор промпта (`constructor/`), и оно построено по слоистой атомарной архитектуре.

## Что где лежит

```
constructor/                    SvelteKit 2 + Svelte 5 (runes) + adapter-static → GitHub Pages
  src/lib/js/                   чистые функции и данные, без Svelte и DOM
  src/lib/svelte/state/         стор-модули (.svelte.js), руны, персистентность
  src/lib/svelte/ui/            презентационные примитивы (Ui*)
  src/lib/svelte/features/      составные блоки с логикой
  src/lib/svelte/widgets/       сборка фич в области экрана
  src/lib/svelte/pages/         экраны целиком
  src/routes/                   SvelteKit: тонкий роут + метаданные
extension/                      Chrome MV3: автопродолжение чата (vanilla JS, без сборки)
template/                       шаблон проекта для новых репозиториев
prompts/                        initial.md (копия мастер-шаблона), continue.md, README.md
scripts/ai-sync.mjs             генератор .ai/MAP.md и валидатор модулей
.ai/                            вторая память агента (STATE.md, MAP.md, README.md)
docs/                           эта документация
```

## Слои и направление зависимостей

- Разрешено импортировать **только вниз**: `pages → widgets → features → ui → state → js`.
- Запрещено: `js → state`, `ui → features`, любой импорт «вверх», импорт соседа по слою.
- Импорт — только через barrel `index.js` нижнего слоя и по алиасу `$lib/...`.
- `routes/` — тонкий: `<ConstructorPage />` + `svelte:head`. Без логики.
- `js` не импортирует Svelte вообще.

## Анатомия модуля

```
constructor/src/lib/svelte/ui/UiField/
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
import PromptForm from '$lib/svelte/features/PromptForm';

// ❌ сосед по слою
import UiField from '../UiField/index.js';

// ✅ только вниз и только через barrel
import UiField from '$lib/svelte/ui/UiField/index.js';
```

## Как добавить модуль

1. Папка в нужном слое (`PascalCase` для компонентов, `camelCase` для функций).
2. `<Name>.schema.json` с `description` и `imports`.
3. Реализация.
4. `index.js` с реэкспортом.
5. `npm run ai:sync` — проверит структуру и обновит `.ai/MAP.md`.

## Условные блоки шаблона промпта

Мастер-шаблон — `constructor/src/lib/js/promptTemplate/promptTemplate.md`.
Плейсхолдеры `{{KEY}}` подставляются значениями формы, блоки `{{#if FLAG}}…{{/if}}` включаются по флагам из `renderPrompt.promptFlags` (например, `DEPLOY_VPS` — только при деплое на VPS). После правки шаблона копируй его в `prompts/initial.md`.

Ориентиры: FSD <https://feature-sliced.design/>, Atomic Design <https://atomicdesign.bradfrost.com/>, Bulletproof React <https://github.com/alan2207/bulletproof-react>.

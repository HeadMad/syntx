# Архитектура

Слоистая атомарная архитектура. Идея: каждая единица кода — отдельный модуль-папка с контрактом; слои знают только про нижние.

## Слои и направление зависимостей

```
src/lib/js/                  чистые функции и данные, без Svelte и без DOM
src/lib/svelte/state/        стор-модули (.svelte.js), руны, персистентность
src/lib/svelte/ui/           презентационные примитивы (кнопка, поле, модалка)
src/lib/svelte/features/     составные блоки с логикой (форма, список, панель)
src/lib/svelte/widgets/      сборка фич в самостоятельные области экрана
src/lib/svelte/pages/        экраны целиком, без знания о роутере
src/routes/                  SvelteKit: только сборка страниц и метаданные
```

- Разрешено импортировать **только вниз**: `pages → widgets → features → ui → state → js`.
- Запрещено: `js → state`, `ui → features`, любой импорт «вверх», импорт соседа по слою.
- Импорт — по алиасу `$lib/...`, не относительными путями через слои.
- `routes/` — тонкий: `<Page />` + `export const prerender = true` + SEO. Без бизнес-логики.
- Модуль `js` не импортирует Svelte вообще.

## Анатомия модуля

```
src/lib/svelte/ui/UiField/
├── UiField.svelte            # реализация
├── UiField.schema.json       # контракт: props, события, зависимости
└── index.js                  # barrel: единственная публичная точка входа
```

Для не-Svelte модулей — `<name>.js` или `<name>.svelte.js` (для сторов) вместо `.svelte`.

`index.js` — короткий реэкспорт, никакой логики:

```js
// компонент
export { default } from './UiField.svelte';

// стор-синглтон
import createUiState from './uiState.svelte.js';
export const uiState = createUiState();
export default uiState;

// чистая утилита с несколькими экспортами
export { formatDuration, formatNumber } from './format.js';
```

## Схема `<Name>.schema.json`

```json
{
  "name": "UiField",
  "type": "component",
  "svelteVersion": 5,
  "description": "Form field with label, hint and bindable value",
  "imports": [],
  "props": [
    { "name": "label", "type": "string", "required": false, "defaultValue": "''" },
    { "name": "value", "type": "string", "required": false, "defaultValue": "''", "isBindable": true },
    { "name": "disabled", "type": "boolean", "required": false, "defaultValue": false },
    { "name": "oninput", "type": "function|null", "required": false }
  ]
}
```

- `description` — одно осмысленное предложение: именно оно попадает в `.ai/MAP.md`.
- `imports` — модули, от которых зависит этот (по нему проверяются границы слоёв).
- Схема обновляется в том же коммите, что и изменение публичного API.

## Правильно / неправильно

```js
// ❌ ui импортирует фичу (вверх)
import { ChatList } from '$lib/svelte/features/ChatList';

// ❌ соседи по слою
import UiField from '../UiField/index.js';

// ✅ только вниз и только через barrel
import { UiField } from '$lib/svelte/ui/UiField';
```

## Ориентиры

- Feature-Sliced Design — <https://feature-sliced.design/>
- Atomic Design (Brad Frost) — <https://atomicdesign.bradfrost.com/>
- Bulletproof React — <https://github.com/alan2207/bulletproof-react>

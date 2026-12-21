# Данные

Пользовательских данных на сервере нет. Всё живёт в браузере: наборы конфигураций (сеты) и черновик — в IndexedDB, доступ к ним — только через `generatorState` и модуль `js/idb`.

## IndexedDB

- База: `syntx-start-prompt`, версия `1`.
- Сторы:
  - `sets` — ключ `id`; запись: `{ id, name, kind: 'start' | 'system', values: Record<KEY, string>, createdAt, updatedAt }`.
  - `meta` — ключ `key`; записи: `{ key: 'draft', value: { start, system } }` и `{ key: 'last', value: { tab, activeSetId } }`.
- Операции: `openDb()`, `dbGetAll`, `dbGet`, `dbPut`, `dbDelete` — промис-обёртки над одной транзакцией.
- Схема создаётся в `onupgradeneeded`; при изменении структуры поднимать `DB_VERSION` и дописывать миграцию.

## Сеты

- Фабрика (`setFactory`): `createSet({ name, kind, values })`, `patchSet(set, patch)`, `normalizeSet(raw)` (валидация при импорте и чтении), `defaultSetName(kind)`.
- Название по умолчанию: «Стартовый промпт» / «Системный промпт».
- Экспорт: `{ app, version, exportedAt, sets: [...] }`; импорт принимает и такой объект, и просто массив; `normalizeSet` отбраковывает записи с чужим `kind` или без `values`.
- Сортировка списка — по `updatedAt` убыванию, фильтр по `kind === tab`.

## Каталоги полей

- `startFields` — `START_GROUPS`, `START_SELECTS`, `START_TEXTS`, `defaultStartValues()`.
- `systemFields` — `SYSTEM_GROUPS`, `SYSTEM_SELECTS`, `SYSTEM_TEXTS`, `defaultSystemValues()`.
- Условия видимости: `visibleIf: { key, equals | startsWith | includes }` → `fieldVisibility.visibleOf(list, values)`.
- Дефолты: тексты из `DEFAULT_*`, селекты — первая опция (`DEPLOY` по умолчанию `GitHub Pages (static)`).

## Шаблоны и рендер

- `templates/start.md` и `templates/system.md` — markdown с `{{KEY}}` и блоками `{{#if FLAG}}…{{/if}}` (вложенность не поддерживается).
- `renderPrompt.promptFlags(values)`: `DEPLOY_PAGES`, `DEPLOY_VPS`, `DEPLOY_HOSTED`, `GITHUB_PRIVATE`, `MODEL_EXAMPLES` (непустое поле примеров).
- `renderPrompt(template, values)` → готовый текст; `unfilledKeys(template, values)` → пустые плейсхолдеры активных блоков.
- Производные значения стартового промпта: `GITHUB_PAT_SCOPES` (список) и `GITHUB_PAT_SHORT` (строка) из `patScopes`.
- Права PAT: Contents + Metadata всегда; Pages + Workflows при деплое на Pages; Secrets при `PAT в Secrets GitHub Actions`; Administration (опц.) для приватного репо.

## Миграция со старой версии

Если в IndexedDB нет ни сетов, ни черновика, но есть `localStorage['syntx-workflow.constructor.v2']`, при старте создаётся сет «Импорт из старой версии» (вид `start`).

## Черновик

`generatorState.persist()` пишет `meta` на каждое изменение значений (вызывается из `$effect` на странице): черновик обеих вкладок и последнюю вкладку/активный сет.

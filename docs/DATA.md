# Данные

Приложение — конструктор: пользовательских данных на сервере нет, всё состояние живёт в браузере.

## Состояние конструктора

- Хранилище: `localStorage`, ключ `syntx-workflow.constructor.v2` (версия в ключе — при смене формы поднимать).
- Формат: плоский объект `Record<KEY, string>`, ключи совпадают с `key` полей каталога и с плейсхолдерами шаблона.
- Пишет и читает только слой `state` (`constructorState`): `init()` на `onMount`, `persist()` в `$effect`.

## Каталог полей

`constructor/src/lib/js/fieldCatalog/fieldCatalog.js` — единственный источник правды о полях:

- `SELECTS` — селекты (STACK, BUILD, STORAGE, UI_LANG, DEPLOY, VPS_AUTH, VISIBILITY, GITHUB_ACCESS);
- `TEXTS` — текстовые поля (PROJECT_*, GITHUB_*, VPS_*, STYLE, EXTRA);
- `visibleIf` — условие видимости: `{ key, equals | startsWith | includes }`, например поля VPS видны только при `DEPLOY` → `VPS …`;
- `defaultValues()` — дефолты (первый пункт каждого селекта; `DEPLOY` по умолчанию — `GitHub Pages (static)`).

## Производные значения

- `promptFlags(values)` — флаги условных блоков шаблона: `DEPLOY_PAGES`, `DEPLOY_VPS`, `DEPLOY_HOSTED`, `GITHUB_PRIVATE`.
- `renderPrompt(template, values)` — активные блоки + подстановка `{{KEY}}`.
- `unfilledKeys(template, values)` — пустые плейсхолдеры активных блоков (показываются предупреждением).
- `patScopes(values)` / `patSummary` / `patShort` — права fine-grained PAT:
  - всегда `Contents: Read and write` + `Metadata: Read`;
  - `Pages`, `Workflows` — при деплое на GitHub Pages;
  - `Secrets` — при способе «PAT в Secrets GitHub Actions»;
  - `Administration: Read` — при приватном репозитории (опционально).

## Шаблон промпта

`constructor/src/lib/js/promptTemplate/promptTemplate.md` — markdown с `{{KEY}}` и блоками `{{#if FLAG}}…{{/if}}` (вложенность не поддерживается). Копия — `prompts/initial.md`.

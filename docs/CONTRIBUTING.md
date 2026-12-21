# Как контрибьютить

## Создать модуль за 4 шага

1. **Папка в слое.** `PascalCase` для компонентов/фич (`UiField`, `PromptForm`), `camelCase` для функций и сторов (`slugify`, `constructorState`).
2. **Схема.** `<Name>.schema.json`: `description`, `imports`, `props`/`exports`/`methods`.
3. **Реализация.** `<Name>.svelte` / `<name>.js` / `<name>.svelte.js`.
4. **Barrel.** `index.js` — только реэкспорт.

Проверка: `npm run ai:sync` — упадёт, если чего-то не хватает.

## Изменить публичный API

Правишь реализацию → правишь схему → `npm run ai:sync` — всё в одном коммите.

## Поправить шаблон промпта

1. Правь `constructor/src/lib/js/promptTemplate/promptTemplate.md`.
2. Если добавил `{{KEY}}` — добавь поле с тем же `key` в `constructor/src/lib/js/fieldCatalog/fieldCatalog.js` (или вычисляемое значение в `constructorState`).
3. Скопируй шаблон в `prompts/initial.md`.
4. Проверь: `npm run check` и рендер на дефолтах (незаполненных плейсхолдеров быть не должно).

## Коммиты

Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`.
Один коммит = одно логическое изменение.

## Конец задачи

1. `npm run ai:sync && npm run check | tail -n 20 && npm run build | tail -n 10`
2. Обновить `.ai/STATE.md` (≤ 25 строк), при необходимости — `PROJECT.md`.
3. `git add -A && git status` — `.env` не в индексе.
4. `git commit && git push` (токен из `.env`, одноразовый `http.extraheader`).

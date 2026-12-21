# Как контрибьютить

## Создать модуль за 4 шага

1. **Папка в нужном слое.** Имя — `PascalCase` для компонентов/фич (`UiField`, `ChatList`),
   `camelCase` для функций и сторов (`formatDuration`, `uiState`).
2. **Схема.** `<Name>.schema.json` с `description`, `props`/`methods`, `imports`.
3. **Реализация.** `<Name>.svelte` / `<name>.js` / `<name>.svelte.js`.
4. **Barrel.** `index.js` — только реэкспорт.

Проверка: `pnpm run ai:sync` — упадёт, если чего-то не хватает.

## Изменить публичный API

- Правишь реализацию → правишь схему → правишь строку в `.ai/MAP.md` через `pnpm run ai:sync`
  — всё в одном коммите.

## Коммиты

Conventional Commits: `feat:`, `fix:`, `refactor:`, `docs:`, `chore:`, `test:`.
Один коммит = одно логическое изменение.

## Конец задачи

1. `pnpm run ai:sync && pnpm run check | tail -n 20`
2. Обновить `.ai/STATE.md` (≤ 25 строк).
3. `git add -A && git status` — `.env` не в индексе.
4. `git commit && git push`.

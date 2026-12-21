# PROJECT — Syntx Start Prompt

## Видение

Офлайн-генератор промптов в браузере: собирает **стартовый промпт** для ИИ-агента (бриф на проект) и **системный промпт** для модели (роль, правила, формат). Конфигурации сохраняются **сетами** в IndexedDB, приложение ставится как **PWA** и живёт на `syntx.headmad.ru`.

## Инварианты

- Стек: SvelteKit 2 + Svelte 5 (runes) + Vite 6, `@sveltejs/adapter-static`.
- Пакетный менеджер: npm (lock в корне).
- Слои: `src/lib/js` → `svelte/state` → `svelte/ui` → `svelte/features` → `svelte/widgets` → `svelte/pages` → `src/routes`.
- У каждого модуля: папка + реализация + `<Name>.schema.json` + `index.js`; `npm run ai:sync` валидирует.
- Два вида промптов: `kind: 'start' | 'system'`. Поля — `startFields` / `systemFields`, шаблоны — `templates/start.md` / `templates/system.md`, ключи `{{KEY}}` = `key` полей.
- Хранилище: IndexedDB `syntx-start-prompt` v1, сторы `sets` (keyPath `id`) и `meta` (keyPath `key`).
- PWA: `static/manifest.webmanifest`, `static/sw.js`, иконки 192/512 + maskable, регистрация SW в `+layout.svelte` (только PROD).
- Деплой: GitHub Pages, `static/CNAME` = `syntx.headmad.ru`; `BASE_PATH` не задаётся (сайт в корне домена).
- Секреты — только в `.env` (в `.gitignore`).

## Роадмап

- [x] M0. Каркас генератора стартового промпта (слои + схемы + `ai:sync`)
- [x] M1. Генератор системного промпта (вторая вкладка, свой каталог полей и шаблон)
- [x] M2. Сеты в IndexedDB: CRUD, дублирование, экспорт/импорт JSON, черновик, миграция из localStorage
- [x] M3. PWA: манифест, иконки, service worker, офлайн
- [x] M4. Кастомный домен `syntx.headmad.ru` (CNAME + Pages API)
- [ ] M5. Шаринг сета ссылкой (сжатое состояние в `#hash`, без сервера)
- [ ] M6. Экспорт одного сета и превью вставки в чат (Markdown → plain)
- [ ] M7. `ai:sync` проверяет границы слоёв по `imports` из схем

## Журнал решений

| Дата | Решение | Почему |
|------|---------|--------|
| 2026-12-21 | Репозиторий — только генератор промптов, приложение в корне (`constructor/` убран) | один продукт — один репозиторий, `syntx-start-prompt` |
| 2026-12-21 | Данные в IndexedDB, а не localStorage | сеты с метаданными, объём, задел под офлайн-синк |
| 2026-12-21 | Свой `sw.js` без vite-plugin-pwa | минимум зависимостей: навигация network-first, статика cache-first |
| 2026-12-21 | Кастомный домен, `BASE_PATH` не используется | сайт живёт в корне `syntx.headmad.ru` |
| 2026-12-21 | Системный промпт — отдельный шаблон и отдельные поля | разные аудитории (агент-разработчик vs модель), но один стор и одни сеты |

## Ссылки

- Приложение: <https://syntx.headmad.ru>
- Репозиторий: <https://github.com/HeadMad/syntx-start-prompt>

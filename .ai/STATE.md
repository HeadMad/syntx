# STATE

## Сделано (последний шаг)
- Шапка: логотип — всегда ссылка на главную (`a.logo`), имя/таглайн проекта — кнопка, открывает `UiSheet` (проект остаётся открытым). На главной имя «SYNTAX» — ссылка на главную.
- Полоса внизу на мобильных: `manifest.webmanifest` `theme_color` → `#f6f8fa` (цвет фона), `background_color` → `#f6f8fa`; meta theme-color = фон темы (`#f6f8fa` / `#0d1117`).
- Убраны все `subtitle` у `UiCard` (мелкие пояснения). `UiCard` `hint` перенесён вправо от заголовка (`head-right`); важные пояснения (слои архитектуры, пакеты правил) переведены в `hint`.
- GitHub-карточка: «Путь к токену в песочнице» — последнее поле (после ветки и PAT).
- Типы проектов: «Свободный (свой вариант)» убран из списка; под списком надпись «Добавить свой» → добавляет «Свой тип проекта» (`archetypeId: 'custom'`). Выбранный тип подсвечен серым целиком (`acc-head.active` + `acc-item.open` = `--c-surface-2`), панель технологий белая (`--c-surface` + border).
- Чекбоксы/радио: единый глобальный `accent-color: var(--c-control-accent)` (токен = `var(--c-accent)`, зелёный в обеих темах).
- Промпты: плюс из шапки карточки убран, под списком — «Добавить промпт» (`.add-own`).

## Изменённые файлы
- apps/pwa/src/app.css, static/manifest.webmanifest
- apps/pwa/src/lib/ui/UiCard/UiCard.svelte
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/lib/features/ProjectWizard/ProjectWizard.svelte
- apps/pwa/src/lib/features/PromptGenerator/PromptGenerator.svelte
- .ai/STATE.md

## Следующий шаг
- Проверить деплой и отображение на реальном мобильном (safe-area/theme-color).

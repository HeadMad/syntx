# STATE

## Сделано
- Тема: убран синий акцент — `--c-accent` нейтральный серый (светлая #57606a, тёмная #8b949e), логотип-плашка инвертирована (`--c-text` / `--c-bg`).
- Список проектов: убрана кнопка «Открыть» (карточка кликабельна); на время мастера список скрывается.
- Мастер: чекбокс GitHub — слева от заголовка карточки «Привязка репозитория» (UiCard получил слот `leading`); шаг «Технологии» удалён (5 шагов).
- Шаг «Тип проекта и технологии»: архетипы — аккордеоном, под выбранным раскрывается панель без обводки (`--c-surface-2`) с чекбоксами технологий и строкой добавления; свои технологии хранятся в `module.customTechs` (снятие галочки не удаляет, справа иконка удаления).
- Шапка: вместо SYNTAX показывается название проекта (логотип + название).
- Промпты: «+» открывает экран нового промпта — тип (стартовый / системный общий / системный для модели), для модели — выбор ИИ и модели, роль (+своя), навыки (+свой), свободный текст; в списке таглайн «Системный для модели: …». Свои промпты хранят kind/vendor/modelId/roleId/skills/text; `composeCustom` собирает базу по типу + текст.
- Протокол: в системные промпты (общий и для модели) добавлены блоки «Точки входа» и «Вторая память» (`entriesBlock`, `memoryBlock`).
- Счётчик символов один (убран дубль `stats` в CopyCard), красный при перевале за 4000.

## Изменённые файлы
- apps/pwa/src/app.css, lib/ui/UiCard/UiCard.svelte, lib/ui/CopyCard/CopyCard.svelte
- apps/pwa/src/lib/features/ProjectList/ProjectList.svelte, ProjectWizard/ProjectWizard.svelte, PromptGenerator/PromptGenerator.svelte
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/lib/js/protocolAdapter/protocolAdapter.js, lib/state/projectsStore/projectsStore.svelte.js
- apps/pwa/src/routes/+page.svelte
- packages/protocol/compiler/buildPrompts.js

## Следующий шаг
- Проверить деплой на GitHub Pages (жёсткая перезагрузка из-за service worker).

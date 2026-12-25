# STATE

## Сделано
- Re-auth переехал из отдельного блока под контентом в общий список промптов на странице проекта (пункт «Восстановить доступ к репо» при включённом GitHub); `features/ReauthBox` удалён, `showReauth` из `WorkspaceLayout` и страницы проекта убран.
- Кнопка «+» добавления промпта вынесена в заголовок карточки «Промпты проекта» (UiCard получил слот `actions`); форма нового промпта раскрывается внутри карточки над списком.
- Логотип в шапке заменён на SVG-знак SYNTAX (currentColor, 22×23) внутри акцентной плашки.
- Без изменений с прошлого шага: шапка мастера (заголовок + «Шаг X из N», nowrap), фикс-панель «Назад/Далее», карточки по блокам, якорь поповера UiMenu.

## Изменённые файлы
- apps/pwa/src/lib/ui/UiCard/UiCard.svelte
- apps/pwa/src/lib/features/PromptGenerator/PromptGenerator.svelte
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/routes/project/+page.svelte
- apps/pwa/src/lib/features/ReauthBox (удалён)

## Следующий шаг
- Проверить деплой на GitHub Pages (жёсткая перезагрузка из-за service worker).

# STATE

## Сделано
- Шапка мастера: вместо степпер-точек — заголовок текущего листа и таглайн «Шаг X из N»; шапка не переносится (nowrap), иконка темы не уезжает.
- Мастер разбит на отдельные карточки по смысловым блокам (формат, название, репозиторий, тип, технологии, архитектура, слои, правила, память, файлы агента).
- Нижняя панель «Назад» (30%) / «Далее|Создать» (остальное) закреплена `position: fixed` у нижнего края экрана; ошибки валидации показываются над кнопками.
- UiMenu: поповер позиционируется от нажатой кнопки (брался инстанс компонента вместо DOM-элемента; теперь rect берётся из `event.currentTarget`).
- Страница проекта: Reauth-блок скрыт в режиме редактирования (`showReauth={!editing}`).
- PromptGenerator переделан: список промптов (встроенные + свои), детали открываются только после выбора, «Назад к списку», добавление/редактирование/удаление своих промптов. В `projectsStore` добавлено поле `prompts.custom`.

## Изменённые файлы
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/lib/ui/UiMenu/UiMenu.svelte
- apps/pwa/src/lib/features/ProjectWizard/ProjectWizard.svelte
- apps/pwa/src/lib/features/PromptGenerator/PromptGenerator.svelte
- apps/pwa/src/lib/state/projectsStore/projectsStore.svelte.js
- apps/pwa/src/routes/project/+page.svelte

## Следующий шаг
- Проверить деплой на GitHub Pages (жёсткая перезагрузка из-за service worker).

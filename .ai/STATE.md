# STATE

## Сделано
- Бренд компактный: «СИНТЕКС» + таглайн «ai toolkit», логотип ведёт на главную (убран link «К проектам»).
- Шапка очищена: убраны ссылка «К проектам», бейдж проекта и кнопка «Поделиться»; имя активного проекта — под заголовком бренда на странице проекта.
- На странице проекта действия спрятаны в меню (три точки): Поделиться ссылкой, Редактировать, Удалить.
- Мастер умеет редактировать существующий проект (ProjectWizard project/onSaved/onCancel, projectsStore.update) и кликать по пройденным шагам.
- Главная: кнопка «Добавить проект» в шапке (слот actions), плашка из тела страницы убрана.
- Исправлен баг списка: клик по строке/«Открыть» вызывает projectsStore.select(id) перед переходом.

## Изменённые файлы
- apps/pwa/src/lib/widgets/WorkspaceLayout/*, routes/+page.svelte, routes/project/+page.svelte
- apps/pwa/src/lib/features/{ProjectWizard,ProjectList}
- apps/pwa/src/lib/state/projectsStore/projectsStore.svelte.js
- .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

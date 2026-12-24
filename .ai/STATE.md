# STATE

## Сделано
- Поэтапный мастер создания проекта: шаг 0 формат (простой/моно), шаг 1 тип проекта + редактор стека с кэшем по архетипу, шаг 2 название/настройки.
- Переключатель режима Simple/Pro с подсказкой в шапке (ModeToggle).
- Лаконичный степпер (круглые цифры + заголовок активного шага ниже).
- Material Symbols Outlined: подключён шрифт в app.html, добавлен UiIcon; эмодзи убраны из UI.
- Действия проекта (поделиться/дублировать/удалить) спрятаны в поповер по иконке more_vert (UiPopover, ProjectList).
- Технологичный редизайн (app.css, WorkspaceLayout, +page.svelte).

## Измененные файлы
- apps/pwa/src/app.css, app.html, routes/+page.svelte
- apps/pwa/src/lib/ui/{UiIcon,UiPopover}/(new), ModeToggle, features/ProjectList, ProjectWizard, widgets/WorkspaceLayout, js/protocolAdapter
- .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages после push.

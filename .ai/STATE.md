# STATE

## Сделано
- Дизайн реорганизован под дизайн-систему GitHub (светлая и тёмная темы: цвета фона, поверхностей, границ, акцентов и кнопок в стиле GitHub).
- Кнопки в шапке (иконка закрытия, меню действий, переключение темы) переведены на новый вариант `variant="icon-plain"` — без обводки, без фона, с мягкой подсветкой при наведении.
- Выполнена проверка и сборка (`pnpm --filter pwa build`).

## Измененные файлы
- apps/pwa/src/app.css
- apps/pwa/src/lib/ui/UiButton/UiButton.svelte
- apps/pwa/src/lib/ui/UiMenu/UiMenu.svelte
- apps/pwa/src/lib/ui/ThemeToggle/ThemeToggle.svelte
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

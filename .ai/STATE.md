# STATE

## Сделано
- Бренд SYNTAX (англ.) + таглайн ai toolkit; заголовки страниц обновлены.
- Иконки подсказок — справа от заголовков (UiCard hint, ChipSelect, поля мастера).
- Страница не масштабируется (viewport maximum-scale=1, user-scalable=no), прокрутка сохранена.
- Поповеры переведены на нативный HTML popover API (top layer) с позиционированием по viewport: UiHint, новый UiMenu; удалён UiPopover.
- Пустое состояние списка показывается только без мастера и содержит кнопку «Добавить проект».
- Шапка: на главной иконка «+» и переключатель темы (ThemeToggle, тема в localStorage через data-theme).
- В мастере шапка: кнопка «назад», степпер, иконка корзины (сброс/удаление); логотип и название скрыты.
- Список проектов: действия в UiMenu, клик по строке/«Открыть» открывает выбранный проект.

## Изменённые файлы
- apps/pwa/src/app.css, app.html, routes/{+layout.svelte,+page.svelte,project/+page.svelte}
- apps/pwa/src/lib/ui/{UiCard,CopyCard,ChipSelect,UiHint,UiMenu(new),ThemeToggle(new)} (UiPopover удалён)
- apps/pwa/src/lib/state/themeStore(new), widgets/WorkspaceLayout, features/{ProjectList,ProjectWizard}
- apps/pwa/src/lib/js/protocolAdapter (WIZARD_STEPS), .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

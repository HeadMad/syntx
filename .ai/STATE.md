# STATE

## Сделано
- Акцент зелёный: `--c-accent` светлая #1f883d / тёмная #2ea043 (hover #1a7f37 / #3fb950); `color-scheme`, фон html = `--c-bg`, `overscroll-behavior: none`.
- Убрана синяя полоса внизу на мобильных: manifest `theme_color` → #1f883d, `background_color` → #f6f8fa; meta theme-color обновляется из темы (app.html + themeStore).
- Описание проекта: поле «Краткое описание» в мастере (шаг 1), хранится в `project.description`, показывается таглайном в шапке проекта; на карточке — полное описание.
- Шапка проекта: клик по имени открывает `UiSheet` (новый ui-компонент): на широких — центрированное модальное окно, на узких — bottom sheet; внутри карточка проекта (иконка, имя, мета, описание) и действия: поделиться, редактировать, экспортировать JSON, удалить.
- Монорепозиторий: на шаге 1 три карточки — «Название и описание», «Монорепозиторий» (список приложений), «Привязка репозитория»; поле «Имя корня» убрано, `rootName` = название проекта. Для одиночного — две карточки.
- Аккордеон технологий: панель получила отступ сверху (`margin: var(--sp-3)`).
- Экспорт/импорт: `projectsStore.exportFile(id)` (скачивание `<slug>.syntx.json`) и `importJson(raw)`; добавлено в меню списка проектов, в меню страницы проекта и в sheet. Кнопка «+» в шапке — popover «Новый проект» / «Загрузить проект» (выбор JSON → импорт и переход в проект).

## Изменённые файлы
- apps/pwa/src/app.css, app.html, static/manifest.webmanifest
- apps/pwa/src/lib/ui/UiSheet/{UiSheet.svelte,index.js,UiSheet.schema.json} (новый)
- apps/pwa/src/lib/state/{projectsStore,themeStore}
- apps/pwa/src/lib/widgets/WorkspaceLayout/WorkspaceLayout.svelte
- apps/pwa/src/lib/features/{ProjectWizard,ProjectList}, routes/+page.svelte
- apps/pwa/src/lib/js/protocolAdapter/protocolAdapter.js

## Следующий шаг
- Проверить деплой на GitHub Pages.

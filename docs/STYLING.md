# Стили

## Токены

Все цвета, отступы, радиусы и длительности — CSS-переменные из `src/app.css`.
Магические числа в `<style>` модулей запрещены.

| Группа | Префикс | Примеры |
|--------|---------|---------|
| Отступы | `--sp-*` | `--sp-1: 4px` … `--sp-6: 32px` |
| Шрифт | `--fs-*` | `--fs-xs`, `--fs-sm`, `--fs-md`, `--fs-lg`, `--fs-xl` |
| Радиусы | `--r-*` | `--r-sm`, `--r-md`, `--r-lg` |
| Цвета | `--c-*` | `--c-bg`, `--c-surface`, `--c-surface-2`, `--c-border`, `--c-text`, `--c-muted`, `--c-accent`, `--c-accent-hover`, `--c-accent-text`, `--c-code-bg`, `--c-code-text`, `--c-warn-bg`, `--c-warn-border` |
| Длительности | `--dur-*` | `--dur-fast: 120ms`, `--dur-base: 200ms` |
| Шрифты | `--font-*` | `--font-sans`, `--font-mono` |

## Темы

- Светлая — значения по умолчанию в `:root`.
- Тёмная — `@media (prefers-color-scheme: dark)` в том же файле.

## Правила

- Стили компонента — только в его `<style>` (Svelte scoped).
- Глобальный CSS — только `src/app.css`: токены + сброс.
- Сквозные обёртки (sticky-колонки сетов и превью) стилизуются в `GeneratorWorkspace`, а не внутри чужих компонентов.
- Цвет `theme-color` для PWA — `#2f6feb` (совпадает с `--c-accent` светлой темы), в `app.html`.

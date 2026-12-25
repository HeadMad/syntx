# STATE

## Сделано
- Убран переключатель Simple/Pro: режим навсегда `pro` (projectsStore.mode = 'pro', ModeToggle удалён).
- Подсказки к блокам/полям спрятаны под иконку `help` (UiHint → поповер по клику).
- Re-auth сниппет и подсказка переписаны: только репозиторий + PAT + файл вне репо (~/.syntx/auth.env), без git clone.
- Поповеры/меню закрываются при клике снаружи, потере фокуса, Escape и blur окна (UiHint, UiPopover, ProjectList).

## Изменённые файлы
- apps/pwa/src/lib/ui/{UiHint(new),UiPopover,CopyCard,ChipSelect}
- apps/pwa/src/lib/features/{ProjectList,ProjectWizard,ReauthBox}
- apps/pwa/src/lib/state/projectsStore/projectsStore.svelte.js
- apps/pwa/src/lib/widgets/WorkspaceLayout, packages/protocol/compiler/buildPrompts.js
- .ai/MAP.md

## Следующий шаг
- Проверить деплой на GitHub Pages.

# STATE

## Сделано — полный цикл проекта в расширении (мастер + генератор промптов + применение)
- `scripts/build-extension-protocol.js` → `apps/extension/src/protocol.js` (инлайн `packages/protocol`: compiler + configs),
  `pnpm ext:sync`. Обёртка — `apps/extension/src/app/protocol.js` (ARCHETYPES/MODELS/SKILLS/RULES/FORM_SECTIONS,
  defaultDraft/newModule, composeStart/Common/Model/Reauth, projectPrompts, limitInfo).
- Мастер проекта `src/app/wizard.js`: 3 шага — формат (single/mono + rootName), модули (архетип, путь, стек-чипы,
  язык, добавить/удалить), архитектура (atomicArch, пакеты правил, память, GitHub + repoUrl/branch/tokenPath/pat).
  Состояние — `wizard` в app.js, поля `data-wiz`, чипы `data-action=wizard-*`; `finishWizard()` → проект → view project.
- Промпты `src/app/prompts.js`: вкладки start/common/model/reauth, параметры (сценарий, задача, entry, модель, роль,
  навыки), текст, счётчик 4000, «Копировать» и «Вставить в Syntx».
- Content script: `applyPrompt` (content:apply-prompt) — стартовый в поле ввода, системный в
  `[data-cy=system-prompt-text-input]` (gear → карточка → тумблер → «Общий/Для модели»). Background: `prompt:apply`.
- `normalizeProject` расширен (format, rootName, modules.stack, atomicArch, rules, memory, github, prompts).
- manifest 0.5.0 (+web_accessible: wizard/prompts/protocol), package.json: precheck/ sync/ ext:sync / ext:check.

## Изменённые файлы
- `apps/extension/src/protocol.js` (генерируется), `src/app/{protocol,wizard,prompts}.js`, `src/app/app.js`,
  `src/content.js`, `src/background.js`, `manifest.json`, `apps/extension/package.json`, `package.json`,
  `apps/extension/docs/PROTOCOL.md`, `PROJECT.md`, `.ai/MAP.md`.

## Следующий шаг
- Проверить цикл в браузере: «Новый проект» → 3 шага → «Создать» → вкладки промптов → «Вставить в System prompt»
  (убедиться, что карточка открывается и тумблеры переключаются), затем стартовый → в чат.
- Кандидаты: экспорт проекта в JSON/ZIP (M6), выбор модели на странице по пресету (`select` из SELECTORS.md).

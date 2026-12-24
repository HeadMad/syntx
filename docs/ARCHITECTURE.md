# Архитектура

## Монорепозиторий

```
packages/protocol/   @syntx/protocol: configs/*.json + compiler/buildPrompts.js (чистые функции)
apps/pwa/            SvelteKit 5 + adapter-static, офлайн-PWA
apps/extension/      заглушка под будущее расширение
scripts/ai-sync.js   валидатор модулей + .ai/MAP.md
```

PWA зависит от протокола только через `$lib/js/protocolAdapter` (конфиги, разрешение id → объекты, видимость полей, сборка промптов).

## Слои PWA

```
apps/pwa/src/lib/
  js/        protocolAdapter, storage, shareConfig, clipboard, idGen   — чистые функции, без Svelte/DOM
  state/     projectsStore.svelte.js, customConfigsStore.svelte.js    — классы на рунах, персист в localStorage
  ui/        UiButton, UiCard, UiInput, UiTextarea, UiSelect, Chip, ChipSelect,
             CharCounter, CopyCard, ModeToggle                         — атомарные примитивы
  features/  ProjectList, ProjectWizard, PromptGenerator, ReauthBox   — функциональные блоки
  widgets/   WorkspaceLayout                                          — каркас экрана: шапка, режим, шаринг, Re-auth
apps/pwa/src/routes/
  +layout.js    prerender = true, trailingSlash = 'always'
  +layout.svelte app.css + init сторов + тост
  +page.svelte  WorkspaceLayout → ProjectList + ProjectWizard (и редирект после импорта #cfg)
  project/+page.svelte  WorkspaceLayout(showReauth) → PromptGenerator
```

Правило импортов: строго вниз `routes → widgets → features → ui → state → js`, соседи по слою не импортируют друг друга, импорт только через barrel `index.js` по `$lib/...`.

## Модуль

Каждая папка слоя — 3 файла: реализация, `<Name>.schema.json` (`description` одним предложением + props/state/methods/imports), `index.js`. `pnpm ai:sync` проверяет наличие и генерирует `.ai/MAP.md`.

## Данные

- `localStorage`: `syntx-toolkit.projects.v1` (проекты), `syntx-toolkit.custom.v1` (свои роли и навыки), `syntx-toolkit.ui.v1` (режим и активный проект).
- Модель проекта: `{ id, name, format, rootName, modules[], atomicArch, rules[], memory, github{enabled,repoUrl,branch,tokenPath,pat}, prompts{scenario,task,entry,startSkills,startRules,modelId,roleId,modelSkills} }`.
- Шаринг: `buildShareUrl` кодирует проект в `#cfg=<base64url>`; при загрузке `projectsStore.init()` импортирует его и открывает `/project/?id=…`.

## Промпты

- Стартовый: сценарий + задача + точка входа + навыки + пакеты правил.
- Системный (общий): стек, слои, `.ai/`, GitHub/токен, запреты.
- Системный (для модели): роль, тумблеры Syntx AI, проект, навыки, правила.
- Лимит 4000 символов (`SYSTEM_LIMIT`), жёлтая зона с 3400; `CharCounter` + `limitInfo` + `shrinkHint`.

## PWA и деплой

- `src/service-worker.js` (SvelteKit `$service-worker`): precache `build + files + prerendered`, network-first для навигации.
- `adapter-static({ fallback: '404.html' })`, `BASE_PATH` из env (`''`, если есть `static/CNAME`).
- Workflow: install → ai:sync → check → build → upload-pages-artifact@v3 → deploy-pages@v4.

# AI State

## Сделано (последняя задача)

- Репозиторий перестроен в монорепозиторий `syntx-toolkit` на pnpm: `packages/protocol`, `apps/pwa`, `apps/extension` (заглушка), `scripts/ai-sync.js` (каркас из ТЗ), новый workflow `deploy-pages.yml`.
- `packages/protocol`: 5 конфигов (`archetypes`, `models`, `skills` с PonyTail/schema-first/context-diet, `rules` core/styles/state/js, `forms.schema.json`) + `compiler/buildPrompts.js` (3 промпта, Re-auth, лимит 4000, `shrinkHint`).
- `apps/pwa`: SvelteKit 5 + adapter-static (`fallback: '404.html'`, `BASE_PATH`), PWA (manifest, `src/service-worker.js`, иконки), 5 слоёв без `svelte/` и `pages/`: js (5 модулей), state (2), ui (10), features (4), widgets (1), роуты `/` и `/project`.
- Функционал: мастер (формат → архетип/стек `⚙️` → архитектура/память/GitHub по `forms.schema.json`), генератор 3 вкладок, `CharCounter` (зелёный/жёлтый/красный), Re-auth, шаринг `#cfg=`, режим Простой/Профи, свои роли и навыки.
- Документация переписана: README, PROJECT.md, CLAUDE.md, `docs/ARCHITECTURE.md`.
- Подводные камни: pnpm 12 не читает поле `pnpm` в package.json — `allowBuilds: esbuild` в `pnpm-workspace.yaml`; без `class:` и `{@const}`; CSS-переменные из `app.css`.

## Проверка

- `pnpm ai:sync` — модули валидны; `pnpm --filter pwa check` — 0/0; `pnpm --filter pwa build` — ок; preview отдаёт `/` и `/project/` (200).

## Следующий шаг

- M5: `apps/extension` на общих формах и конфигах протокола (см. PROJECT.md).

# STATE

## Сделано — спецификация протокола `syntx` v2 (`apps/extension/docs/PROTOCOL.md`)
Проект, кода нет: описано, как ИИ разговаривает с расширением.

- **Канал**: у модели нет вызова функций → ИИ→расширение только блок ```syntx``` в конце ответа;
  расширение→ИИ — конверт `<syntx-context v="2" run turn mode>` + текст задачи.
  Блок: `{"v":2,"run","turn","ops":[…]}`; `ops` ≤ 32, ≤ 64 КБ, по порядку, ошибки не отменяют остальные;
  идемпотентность по `run`/`turn`; v1 (`cmd`) читается как v2 (`op`).
- **Три режима**: `flow` (модель в конце ответа сама ставит `next`/`queue`), `plan` (ход 0 — только `plan`
  из шагов с `deps`/`budget`/`model`/`prompt`; дальше по одному шагу, отчёт `step` со статусом,
  коррективы `plan.patch {add,update,remove}`, retry до `budget`, последний шаг → авто-`stop`),
  `debug` (отдельный чат/ран: `map` → сокращённая карта страницы ≤ 120 узлов / 8 КБ с ключами `n<k>`
  и именами `role~…` → `inspect` (селекторы-кандидаты с `×N`) → `probe` → `bind` → `stop`;
  после записи — `settings.bindings[service]`; `next`/`plan` в debug запрещены).
- **Промпты**: библиотека run'а `run.prompts`, задача несёт `prompt:"name"`, модель может прислать
  `{"op":"prompt","name","text"}` и сослаться в том же блоке; плейсхолдеры `{{state.key}}`, `{{turn}}`.
- **Контекст**: `prune` (метки `data-syntx-msg`, цели `#a1`, `caps.prune: delete/truncate/collapse`,
  ≤ 6 реплик за run, не трогаем стартовый промпт/план/последние 2) и `compact` (дайджест → новый чат →
  `turn=0`), авто `need: compact` при 12 ходах / 60 000 символах.
- **Ошибки**: `bad-json`, `unknown-op`, `bad-fields`, `stale-run`, `unknown-step`, `limit-exceeded`,
  `not-allowed-in-mode`, `prune-unsupported`, `stale-node`, `selector-miss` → `errors[]` в конверт.
- **Impact map** (§9) и 4 открытых вопроса (§10): делать ли `prune` вообще, переключать ли модель,
  привязка на сервис или на шаблон URL, отдельная ли дешёвая модель для `digest`.

## Изменённые файлы
- `apps/extension/docs/PROTOCOL.md` (новый), `PROJECT.md` (журнал решений + ссылка).

## Следующий шаг
- Решить §10, затем: `src/protocol/{parse,validate,envelope}.js` + `src/run/runState.js` (flow/plan)
  и `src/adapters/chatgpt.js` (map/inspect/probe/bind) под `debug`; блок-спека v2 — в
  `packages/protocol/configs/commands.config.json`.

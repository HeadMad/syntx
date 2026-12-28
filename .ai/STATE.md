# STATE

## Сделано — спека v2: маркер `<<<syntx … >>>`, профили сервисов, решения по §10
- **Блок** в ответе ИИ больше не фенс: `<<<syntx` … `>>>` (полотно рендерит markdown, фенс → `<pre>` и
  сливается с кодом). `BLOCK_RE=/<<<\s*syntx\s*([\s\S]*?)>>>/gi`, берём последний, читаем `textContent`
  (раскодирован из `&lt;`), старые формы (` ```syntx `, `[[syntx:…]]`) принимаем; начата с новой строки, без отступа.
- **Наборы настроек = профили сервисов** (`docs/PROFILES.md`): `id/title/rev/match{hosts,paths,priority}`,
  `fields` (composer, send, stop, messages, assistant, answer, model{picker,current,item}), `caps`
  (prune/newChat/attach/models), `extract{anchors,depth}`. В комплекте `syntx-text`, `syntx-image`,
  `syntx-video`, `chatgpt`, `claude`, `gemini`; локально в `chrome.storage.local` (local-first),
  синк — кнопками «Сохранить/Загрузить» через Contents API, конфликты по `sha`/`rev`, PAT только
  в `chrome.storage.local` и только в background, в пушимые файлы не попадает.
- **§10 закрыт**: 1) `prune` → только `truncate` по умолчанию, `delete` — галочкой с предупреждением,
  основной путь `compact`; 2) `model` реально переключаем кликами по UI (`model.picker/item/current`,
  ждём до 3 с, иначе `model-switch-failed`); 3) привязка — к профилю по host/path; 4) `digest` — та же
  модель, промпт `system:digest`, можно `"model":"fast"`.
- Impact map §9 дополнен: `src/profiles/`, `src/sync/github.js`, `settings.profiles/activeProfile/github`.

## Изменённые файлы
- `apps/extension/docs/PROTOCOL.md`, `apps/extension/docs/PROFILES.md` (новый),
  `apps/extension/README.md`, `PROJECT.md`.

## Следующий шаг
- Реализация: `src/protocol/{parse,validate,envelope}.js` (новый маркер), `src/profiles/` + вкладка
  «Синхронизация» в настройках, затем `src/run/runState.js` (flow/plan) и адаптер `syntx-text` под debug.

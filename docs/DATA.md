# Данные

IndexedDB `syntx-start-prompt` **v2**, без сервера. Ключи хранилищ — в `src/lib/js/idb/idb.js`.

| Хранилище | keyPath | Что лежит |
|-----------|---------|-----------|
| `projects` | `id` | Проект: `{ id, name, prompts[], createdAt, updatedAt }` |
| `skills` | `id` | Свои навыки: `{ id, name, summary, custom: true }` |
| `meta` | `key` | `ui` (последний экран), `legacyMigrated` |
| `sets` | `id` | Сеты v1 — только для одноразовой миграции |

## Промпт

```json
{
  "id": "…",
  "name": "SvelteKit-инженер",
  "kind": "start | system",
  "values": { "KEY": "значение" },
  "skillIds": ["ponytail", "frontend-design"],
  "createdAt": 0,
  "updatedAt": 0
}
```

- `kind: 'start'` — `values` = поля `startFields`; итоговый текст = `renderPrompt(startTemplate, values + SKILLS_LIST + права PAT)`.
- `kind: 'system'` — `values = { PRESET, TEXT }`; итоговый текст = `TEXT` + раздел «## Навыки» (`skillsSection`).
- **Лимит системного промпта — 4000 символов вместе с навыками** (`SYSTEM_LIMIT` в `promptModel`): textarea ограничена `maxTextChars(skills)`, добавление навыка сверх лимита блокируется.

## Навыки

- Встроенные — `src/lib/js/skills/skills.js` (категории `process`, `design`, `frontend`, `docs`).
- В промпт попадают **выжимкой**: `- **Name** — summary`.
- Свои навыки — в хранилище `skills`, добавляются из `SkillsPicker`.

## Миграция v1 → v2

При первом открытии `#migrateLegacy` читает `sets`, создаёт из каждого сета проект с одним промптом и ставит `meta.legacyMigrated = true`.

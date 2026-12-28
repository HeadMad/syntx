# STATE

## Сделано — наборы селекторов как отдельные сущности + мастер «Тестовый чат»
- `docs/PROFILES.md` → **`docs/SELECTORS.md`** (профилей больше нет).
- **Набор селекторов** — отдельная сущность библиотеки (`id`, `name`, `rev`, `fields[]`, `extract?`,
  `caps?`), **не привязан к странице**; проект назначает себе `project.selectorSet` (селект в карточке
  проекта: «Редактировать» — общий набор, «Создать свой» — копия). Без набора — автоопределение.
- **Поля гибкие**: список `fields: [{key,label,kind,selector,required?,multi?,note?,value?,item?,models?}]`,
  в редакторе «+ поле» / крестик / переставить; well-known ключи `composer, send, stop, messages,
  assistant, answer, newChat, model`; свои ключи — `{{field.<key>}}`, `probe`, `bind`. `required` с `×0` →
  поле на автоопределении + жёлтая пометка «набор неполный».
- **Миграция**: `bindings[projectId][].selectors` (`input/send/canvas/user/assistant/model/modelOption`) →
  набор `custom-<projectId>`; `bindings` остаются списком страниц без селекторов.
- **Мастер «Тестовый чат»** (`SELECTORS.md` §5): выбираем сервис → расширение открывает новую вкладку +
  панель мастера, даёт текст-инструкцию для ИИ; ИИ в ответе шлёт `<<<syntx>>>` с `markup` / `probe` /
  `bind` / `ask{pick}` / `done`; мастер кнопками «Прислать разметку» (вставляет `<<<syntx-html gen of>`,
  ≤ 4 КБ), «Проверить», «Проверить и записать», пикером (`picked: {key, selector, html}`); черновик →
  «Проверить все» → «Сохранить» (`rev++`, `by:"wizard"`). ≤ 30 ходов, только чтение DOM + запись поля.
- **PROTOCOL.md**: §2.3 дополнен `markup`/`ask`/`done`, `bind` — в набор проекта; ссылки и §9/§10 п.3
  переписаны; добавлено, что тот же протокол у мастера и у авто-`debug`.
- Прочее: `README.md` расширения, журнал решений в `PROJECT.md`.

## Изменённые файлы
- `apps/extension/docs/SELECTORS.md` (переименован из PROFILES.md, переписан),
  `apps/extension/docs/PROTOCOL.md`, `apps/extension/README.md`, `PROJECT.md`.

## Следующий шаг
- Код: `src/sets/` (схема набора, редактор полей, picker, probe) → `src/wizard/` (панель + парсер
  `markup/probe/bind/ask/done` + вставка `<<<syntx-html>>>`) → миграция `bindings[].selectors`.

# Наборы настроек (профили сервисов)

Статус: проект, не реализовано. Связано с `docs/PROTOCOL.md` (конверт, режим `debug`, операции `bind`/`probe`).

## 1. Зачем

Профиль — JSON-описание **одной страницы-«драйвера»**: какие поля и объекты на ней искать, что умеем делать.
Профилей много: расширение применяется не только к Syntx, а внутри Syntx — к разным сервисам
(текст/код, изображения, видео). В комплекте: `syntx-text`, `syntx-image`, `syntx-video`, `chatgpt`,
`claude`, `gemini`; пользователь может добавить свой.

## 2. Схема

```json
{
  "v": 1,
  "id": "syntx-text",
  "title": "Syntx · текст и код",
  "builtin": true,
  "rev": 3,
  "updatedAt": "2026-12-24T10:00:00Z",
  "match": { "hosts": ["syntx.headmad.ru"], "paths": ["/chat/*", "/c/*"], "priority": 100 },
  "fields": {
    "composer":  { "selector": "textarea#prompt",        "kind": "textarea", "required": true },
    "send":      { "selector": "button[data-testid=send]", "kind": "button",  "required": true },
    "stop":      { "selector": "button[data-testid=stop]", "kind": "button" },
    "messages":  { "selector": "[data-msg-list] > *",      "kind": "list",    "required": true },
    "assistant": { "selector": "[data-role=assistant]",    "kind": "list",    "required": true },
    "answer":    { "selector": "[data-role=assistant]:last-child", "kind": "block" },
    "model":     { "picker": "button[data-model-picker]",
                   "current": "[data-model-current]",
                   "item": "[data-model='{{model}}']" }
  },
  "caps": {
    "prune": ["truncate"],
    "newChat": "button[data-testid=new-chat]",
    "attach": "input[type=file]",
    "models": ["fast", "smart", "vision"]
  },
  "extract": { "anchors": ["main", "[role=main]", "form", "[contenteditable]"], "depth": 4 }
}
```

- `fields.*.kind`: `input | textarea | contenteditable | button | list | block | menu | custom`.
- Имена полей — стабильный контракт: `composer`, `send`, `stop`, `messages`, `assistant`, `answer`,
  `model.picker` / `model.current` / `model.item`. Остальное — на усмотрение профиля.
- `model.item` — шаблон с `{{model}}` (какой пункт меню нажать); `model.current` — откуда читать
  текущую модель, чтобы убедиться, что переключение сработало.
- `requests`: `caps.prune` — какие способы чистки полотна поддерживает сервис (см. PROTOCOL §6.1).
- `extract` — с чего начинать `map` в отладочном режиме (якоря + глубина), чтобы карта была ≤ 8 КБ.

## 3. Какие профили в комплекте

| id | что | чем отличается |
|---|---|---|
| `syntx-text` | текст/код | поля ввода и ответа, `caps.prune: [truncate]` |
| `syntx-image` | изображения | `answer` — галерея, `caps.prune: []`, ждём догрузку (ждёт появления img) |
| `syntx-video` | видео | `answer` — плеер, долгий ответ (wait до 120 с), `caps.attach` |
| `chatgpt`, `claude`, `gemini` | сторонние чаты | свои селекторы + `caps.prune: [delete|truncate]` |

Как и сейчас: поля пустые → автоопределение, кнопка «Настроить в отладочном режиме» поднимает `debug`-run.

## 4. Выбор профиля

1. При загрузке вкладки: первый профиль, где совпал `match.hosts` (и glob `match.paths`, если задан),
   с наибольшим `priority`, затем — более длинным путём.
2. Пользователь может закрепить вручную (`settings.activeProfile` по вкладке/хосту) — закрепление главнее.
3. Если профиля нет — работаем на автоопределении (v1-поведение), ничего не ломается.
4. Активный профиль едет в конверте: `profile="syntx-text" rev="3"`.

## 5. Хранение — local-first

- `chrome.storage.local`: `settings.profiles` (`id → profile`), `settings.activeProfile`,
  `settings.github` (токен, репо, ветка, путь).
- Токен — **никогда** в `chrome.storage.sync` и **никогда** в content-script (страница не должна его видеть);
  сеть — только из background.
- Встроенные профили лежат в `apps/extension/profiles/<id>.json`, копируются при первом запуске
  с `builtin: true`; правка пользователем создаёт `builtin: false` и `rev+1`.
- В настройках: список профилей, дублировать, экспорт/импорт JSON, «Проверить» (прогнать `probe` по `required`).

## 6. Синхронизация через GitHub-репозиторий

Без синхронизации всё живёт локально. С синхронизацией конфиги — обычные JSON-файлы в репо.

**Настройки → Синхронизация**
- PAT (`github.token`) — поле паролем, хранится только в `chrome.storage.local`;
- `owner/repo`, `branch` (по умолчанию `main`), `path` (по умолчанию `apps/extension/profiles`);
- кнопки: **«Сохранить в репозиторий»**, **«Загрузить из репозитория»**, **«Синхронизировать»**.

**Файлы**: `<path>/<id>.json` + индекс `<path>/index.json` = `{ "v":1, "profiles":[{ "id", "rev", "updatedAt", "sha" }] }`.
Pull = один GET индекса, затем только изменившиеся.

**API** (GitHub Contents, `fetch` из background):
- список: `GET https://api.github.com/repos/{o}/{r}/contents/{path}?ref={branch}` → `[{name, sha}]`
- файл: `GET .../contents/{path}/{id}.json?ref={branch}` → `{content: base64, sha}`
- запись: `PUT .../contents/{path}/{id}.json` с `{message, content(base64), sha?, branch}`
- ошибки: 401/403 — «токен не подходит / нет прав Contents: read-write», 404 — путь/ветка,
  409/422 — конфликт версий.

**Конфликты**: у файла есть `sha`. PUT без `sha` (файла нет) — создание; с `sha` — обновление.
Если 409 — показать diff (локальный `rev`/`updatedAt` против удалённого) и спросить: «взять локальный»,
«взять удалённый», «отмена». Авторазрешение — только при одинаковом `updatedAt` (правок не было).
Удаление: локально удалённый профиль при синке отправляет DELETE (с `sha`).

**Безопасность**
- PAT — fine-grained, `Contents: read/write` только на этот репозиторий; в UI подсказка-ссылка, где выдать.
- Токен не попадает в пушимые файлы, не логируется, в UI показывается замаскированным (`ghp_…4f2a`).
- Лимит: ≤ 50 профилей, ≤ 100 КБ на файл. В `index.json` — без секретов, только метаданные.

## 7. Связь с отладочным режимом

- `bind` из `debug`-run пишет `fields` **в активный профиль** (и в его `rev++`), проставляет
  `by: "debug"`, `at`, `gen`.
- `probe` в настройках/при загрузке проверяет `required`-поля; `×0` → предложить `debug`-run.
- Сам `debug`-прогон начинается с `extract` профиля (`anchors`, `depth`) — потому карта страницы
  и остаётся маленькой.

## 8. Открытые вопросы

1. Тянуть ли заодно и библиотеку промптов (`run.prompts`) в репо — тем же синком, отдельным `prompts/`?
2. Синхронизация по расписанию (при старте браузера) или только по кнопке?
3. Профили на `chrome.storage.sync` (без токена) для переноса между устройствами — или только через репо?

# Наборы селекторов

Статус: проект, не реализовано. Связано с `docs/PROTOCOL.md` (конверт, режим `debug`, операции
`markup`/`probe`/`bind`/`ask`).

## 1. Зачем и что это

**Набор селекторов** — это самостоятельная именованная сущность в библиотеке расширения: список полей
и объектов, которые расширение ищет на странице сервиса. Набор **не привязан к странице** — он лежит
в библиотеке, а **проект** его назначает себе (`project.selectorSet`). Один и тот же набор можно
назначить нескольким проектам; один проект — один набор (плюс «свой» набор-копия, если нужен другой).

Наборы делаются под всё, что угодно: `syntx-text`, `syntx-image`, `syntx-video`, `chatgpt`, `claude`,
`gemini`, плюс свои. Внутри Syntx — разные сервисы (текст/код, изображения, видео), у них разные
наборы. Встроенные наборы лежат в репозитории, свои пользователь создаёт и редактирует в настройках.

**Гибкость**: набор — это не фиксированная анкета, а **редактируемый список полей**. Пользователь
добавляет новое поле с любым именем, удаляет ненужное, переименовывает, переставляет; у каждого поля —
селектор, тип и признаки. Удалить можно даже «обязательное» поле — просто работа проектов, которым оно
нужно, деградирует до автоопределения (см. §3).

## 2. Схема набора

```json
{
  "v": 1,
  "id": "syntx-text",
  "name": "Syntx · текст и код",
  "builtin": true,
  "rev": 4,
  "updatedAt": "2026-12-24T12:00:00Z",
  "root": ".settings-dialog",
  "fields": [
    { "key": "openSettings", "label": "Открыть настройки", "kind": "button", "selector": "…шестерёнка в шапке…", "note": "ставится пикером" },
    { "key": "composer",  "label": "Поле ввода",      "kind": "textarea", "selector": "textarea#prompt", "required": true },
    { "key": "send",      "label": "Кнопка отправки", "kind": "button",   "selector": "button[data-testid=send]", "required": true },
    { "key": "messages",  "label": "Полотно чата",    "kind": "list",     "selector": "[data-msg-list] > *", "required": true },
    { "key": "assistant", "label": "Ответы ИИ",       "kind": "list",     "selector": "[data-role=assistant]", "required": true },
    { "key": "render",    "label": "Рендер файла",    "kind": "block",    "selector": "…" },
    { "key": "modelOv",   "label": "Модель у рендера", "kind": "chip",    "selector": "[data-cy=…]" },

    { "key": "model", "label": "Модель", "kind": "customSelect", "levels": [
        { "open": "[data-cy=ai-select-dialog-dropdown-menu] .el-select__wrapper",
          "item": ".el-select-dropdown__item",
          "option": { "by": "text", "value": "Claude" },
          "current": "[data-cy=ai-select-dialog-dropdown-menu] .dialog-ai-select__option-label" },
        { "open": "[data-cy=model-select-value]",
          "item": "[role=option]",
          "option": { "by": "contains", "value": "Haiku 5.5" },
          "current": "[data-cy=model-select-value] .model-select__value-label" }
      ], "models": ["Claude Haiku 5.5", "Claude Sonnet 5"], "wait": 600 },

    { "key": "modelFilter", "label": "Фильтр моделей", "kind": "toggle",
      "selector": "[data-cy=model-filter]", "state": "class", "stateOn": "model-filter--open",
      "click": "[data-cy=model-filter-toggle]" },
    { "key": "freeChip",  "label": "Фильтр: бесплатные", "kind": "chip", "selector": "[data-cy=model-filter-free]" },
    { "key": "lvl1",      "label": "Фильтр: низкий",     "kind": "chip", "selector": "[data-cy=model-filter-level-1]" },
    { "key": "lvl2",      "label": "Фильтр: средний",    "kind": "chip", "selector": "[data-cy=model-filter-level-2]" },
    { "key": "lvl3",      "label": "Фильтр: высокий",    "kind": "chip", "selector": "[data-cy=model-filter-level-3]" },
    { "key": "lvl4",      "label": "Фильтр: максимум",   "kind": "chip", "selector": "[data-cy=model-filter-level-4]" },
    { "key": "filterReset","label": "Сброс фильтра",     "kind": "button","selector": "[data-cy=model-filter-reset]" },

    { "key": "thinking",  "label": "Размышление",      "kind": "toggle",
      "selector": "[data-cy=toggle-llm-capability-thinking] input.el-switch__input", "state": "aria-checked",
      "click": "[data-cy=toggle-llm-capability-thinking]" },
    { "key": "planning",  "label": "Планирование",     "kind": "toggle",
      "selector": "[data-cy=toggle-llm-capability-planning] input.el-switch__input", "state": "aria-checked",
      "click": "[data-cy=toggle-llm-capability-planning]" },
    { "key": "web",       "label": "Поиск в интернете","kind": "toggle",
      "selector": "[data-cy=toggle-llm-tool-search] input.el-switch__input", "state": "aria-checked" },
    { "key": "code",      "label": "Интерпретатор кода","kind": "toggle",
      "selector": "[data-cy=toggle-llm-tool-code] input.el-switch__input", "state": "aria-checked" },
    { "key": "shell",     "label": "Терминал",         "kind": "toggle",
      "selector": "[data-cy=toggle-llm-tool-shell] input.el-switch__input", "state": "aria-checked" },
    { "key": "files",     "label": "Файлы",            "kind": "toggle",
      "selector": "[data-cy=toggle-llm-tool-files] input.el-switch__input", "state": "aria-checked" },
    { "key": "charts",    "label": "Графики",          "kind": "toggle",
      "selector": "[data-cy=toggle-llm-tool-charts] input.el-switch__input", "state": "aria-checked" },

    { "key": "sysPromptOn", "label": "Системный промпт вкл", "kind": "toggle",
      "selector": "[data-cy=system-prompt-switch] input.el-switch__input", "state": "aria-checked" },
    { "key": "sysPrompt",   "label": "Системный промпт", "kind": "textarea",
      "selector": "[data-cy=system-prompt-text-input]" },
    { "key": "sysScope",    "label": "Промпт: Для модели", "kind": "toggle",
      "selector": "[data-cy=general-or-model-switch] input.el-switch__input", "state": "aria-checked",
      "note": "on = «Для модели», off = «Общий»" },

    { "key": "confirm",   "label": "Подтвердить", "kind": "button", "selector": ".settings-dialog__confirm" },
    { "key": "closeDlg",  "label": "Закрыть настройки", "kind": "button", "selector": ".settings-dialog__close" }
  ],
  "extract": { "anchors": [".settings-dialog", "main", "form"], "depth": 4 },
  "caps": { "prune": ["truncate"], "attach": "input[type=file]" }
}
```

Поля набора:

| поле | смысл |
|---|---|
| `key` | имя, `[a-z][a-zA-Z0-9_]{1,23}`, уникально в наборе; на него ссылаются протокол и промпты (`{{field.price}}`) |
| `label` | человеческое название в редакторе |
| `kind` | `input \| textarea \| contenteditable \| button \| list \| block \| text \| **customSelect** \| **native** \| toggle \| tabs \| custom` |
| `selector` | CSS-селектор; для `customSelect` — `levels[]`, для `native` — `<select>`, для `toggle` — сам переключатель, для `tabs` — `options[]` (см. §2.1) |
| `required` | без него работа проекта деградирует (см. §3) |
| `multi` | список (несколько узлов), по умолчанию для `list` |
| `note` | подсказка человеку и ИИ, что это за поле |
| `root` | (у набора) область поиска полей: `document.querySelector(root)` первым, иначе весь документ; у Syntx — `.settings-dialog` |
| `by` / `at` / `gen` | кто и когда поставил селектор: `manual`, `wizard`, `debug` |
| `levels` / `models` / `wait` | только для `kind: customSelect`; `state` — для `toggle`; `options` — для `tabs` |

- **Хорошо известные ключи** (движок и протокол зовут их по имени): `composer`, `send`, `stop`,
  `messages`, `assistant`, `answer`, `newChat`, `model`. Их можно переименовывать только в редакторе
  с предупреждением; прочие ключи (`price`, `user`, `canvas`, …) — полностью на усмотрение пользователя
  и доступны ИИ через `{{field.<key>}}`, `probe`, `bind` и операции извлечения.
- `extract.anchors/depth` — необязательные: с чего начинать карту страницы в `debug`/мастере, чтобы
  она оставалась ≤ 8 КБ.
- `caps.prune` — какие способы чистки полотна поддерживает сервис (`truncate`/`delete`),
  `caps.attach` — селектор поля загрузки файлов (если есть).

### 2.1 Кастомные контролы: `customSelect`, `toggle`, `tabs`

В Syntx и в сторонних чатах модель, тумблеры и вкладки — **не `<select>` и не `<input type=checkbox>`**, а
кастомные кнопки с поповером (`role=listbox`/`role=option`) и переключатели (`role=switch`). Поэтому у
`customSelect` есть уровни, а не один `selector`.

**Важно**: это **не** нативный `<select>`, поэтому `el.value = ...; dispatch(change)` здесь не работает.
Нативный `<select>` описывается отдельно, `kind: "native"` (`selector: "select#model"`, клик не нужен:
выставить `value` по `option.value`, продублировать `input`+`change`, проверить `el.value`).
Для **кастомного** `customSelect` единственный способ — **клики по DOM**: открыть триггер → найти опцию
по тексту/атрибуту → клик → дождаться, что значение на странице изменилось (`current`).

**`customSelect` — один или несколько каскадных дропдаунов.** В Syntx «Выбор модели» — два: сначала семейство
(`Claude` → `GPT` → …), потом пресет (`Claude Haiku 5.5` → `Claude Sonnet 5` → …). Один уровень = один
дропдаун:

| поле уровня | смысл |
|---|---|
| `open` | кнопка-триггер, кликом раскрывает список |
| `list` | (необязательно) контейнер опций — ждать его появления после клика |
| `item` | селектор **самих опций** (`[role=option]`, `.el-select-dropdown__item`); ищется по всему документу (`:root`), не внутри `open` — поповеры телепортируются в `body` |
| `option` | **как найти опцию**: `{by:"attr", attr:"data-value", value:"claude"}` \| `{by:"template", selector:"[data-value='{{model}}']"}` \| `{by:"text", value:"Claude"}` \| `{by:"contains", value:"Haiku 5.5"}` \| `{by:"index", value:2}` |
| `current` | где прочитать текущее значение, чтобы убедиться, что выбор сработал |

**Поповеры телепортируются.** `el-select`, `el-dropdown`, Element Plus popper, Vue teleport — список
рендерится в `body`, **не внутри кнопки**. Поэтому `item`/`list` ищутся `document.querySelectorAll(...)`,
а не `open.querySelector(...)`. В DOM могут одновременно висеть старые поповеры (от других селектов) —
берём **только видимые** (`el.offsetParent !== null` и `getComputedStyle(el).display !== 'none'`), если
их несколько — последний по порядку в документе. После выбора — `Escape`/клик вне.

**Подвиды кастомного селекта** (`variant`, по умолчанию `dropdown`):

| `variant` | разметка | как выбрать |
|---|---|---|
| `dropdown` | кнопка + поповер `[role=listbox]`/`.menu` | клик по триггеру → клик по опции (алгоритм ниже) |
| `inline` | список чипов/вкладок прямо на странице (`[role=radiogroup]`) | клик по опции без раскрытия |
| `segmented` | группа кнопок-сегментов | клик по опции |
| `input` | поле с выпадающим списком (автокомплит) | фокус → ввести/клик → выбрать из `[role=option]` |

Для `inline`/`segmented` `levels` состоит из одного уровня без `open`: `{ list, option, current }`.

Алгоритм выбора `models[i]`: раскрыть `open` → ждать `list` (до `wait`, по умолчанию 600 мс) → собрать
**видимые** опции (`[role=option]`, `li`, `button` внутри `list`, `aria-disabled!=true`) → сопоставить
по порядку `attr` → `template` → `text` → `contains`; текст нормализуем: `trim`, схлопнуть пробелы,
срезать украшения (`∞`, `%`, цены, «·»), регистр не важен → клик → ждать, пока `current` содержит
выбранную метку (до `wait×3`) → следующий уровень. После последнего — `Escape`, если список ещё открыт.
Не нашли / не сменилось → `select-failed`, а в `errors` следующего конверта — `shown: ["Claude Haiku 5.5", …]`
(что реально было в списке), чтобы модель/человек поправили значение.

`models` — список допустимых значений (`["Claude Haiku 5.5", …]`); `model` в задаче ищется в нём
без учёта регистра и по подстроке; нет в списке — просто передаём в конверте как рекомендацию.

**`native` — настоящий `<select>`** (если он всё-таки есть): `selector`, `models` — значения опций; `value = models[i]` или подстрока `option.textContent`; нативный сеттер + `input`/`change`.
`probe mode:"options"` вернёт `Array.from(el.options).map(o=>o.text)`.

**`toggle` — кастомный переключатель** (`Размышление`, `Планирование`, `Поиск в интернете`, `Терминал`, …):
`selector` — сам переключатель; `state` — откуда читать состояние: `aria-checked` (по умолчанию),
`data-state` (`on`/`off`), `class` (регекс `on|active|checked`). Клик → подождать `wait` → прочитать
состояние заново; не изменилось → `toggle-failed`.

**`tabs` — переключатель-вкладка** («Общий / Для модели» у системного промпта): `options: [{value, selector}]`,
активность читаем по `aria-selected` / `data-state`, клик по `selector`.

**Распознавание.** В мастере и `debug` ИИ не видит страницу, пока не попросит: `probe` умеет режимы
`count`/`text`/`state`/`options` — `{"op":"probe","selector":"button[data-family-picker]","mode":"options"}`
раскрывает список, отдаёт `options: ["Claude","GPT","Gemini"]`, закрывает `Escape` и возвращает как есть;
`mode:"state"` — `on`/`off` для тумблера. `bind` для `select` принимает `levels[].open/list/current`
(а `option` — как есть), для `toggle` — `selector`+`state`.

### 2.2 Реальная разметка Syntx (снята с `syntx.ai/ru/tool`, 2026-12-24)

Диалог настроек — `.settings-dialog` (на широких — сайдбар, на узких — модалка, DOM один и тот же;
существует только когда открыт). Внутри `.settings-dialog__body`:
фильтр моделей `[data-cy=model-filter]`, выбор модели, и три карточки
`[data-cy=settings-card]` с группами `settings-card--group-capabilities`, `--group-tools`, `--group-system-prompt`.

| что | селектор | примечание |
|---|---|---|
| диалог настроек | `.settings-dialog` | ставить `root`, пока не открыт — полей нет |
| закрыть | `.settings-dialog__close` | |
| подтвердить | `.settings-dialog__confirm` | |
| фильтр моделей (раскрыт) | `[data-cy=model-filter]` + класс `model-filter--open` | триггер `[data-cy=model-filter-toggle]` |
| чипы фильтра | `[data-cy=model-filter-free]`, `[data-cy=model-filter-level-1…4]` | `button.model-filter__chip`, состояние — класс, `kind: chip` |
| сброс фильтра | `[data-cy=model-filter-reset]` | `disabled`, когда сбрасывать нечего |
| **семейство модели** | `[data-cy=ai-select-dialog-dropdown-menu]` (Element Plus `el-select`) | кликать `.el-select__wrapper`; значение — `.dialog-ai-select__option-label`; опции — `.el-select-dropdown__item` в **телепортированном** поповере (искать по `document`) |
| **пресет модели** | `[data-cy=model-select-value]` (кастомный `button.model-select__value`) | значение — `.model-select__value-label`; бейдж «бесплатно» — `[data-cy=model-free]`; список пресетов — поповер (уточнить `probe mode:options`) |
| тумблеры «Возможности» | `[data-cy=toggle-llm-capability-thinking]`, `…-planning` | состояние — `input.el-switch__input[aria-checked]`; класс `is-checked` на `.el-switch` |
| тумблеры «Инструменты» | `[data-cy=toggle-llm-tool-search]`, `-code`, `-shell`, `-files`, `-charts` | то же; `shell` и `files` в снятом состоянии включены |
| тумблер «Системный промпт» | `[data-cy=system-prompt-switch]` | `input.el-switch__input[aria-checked]` |
| текст системного промпта | `[data-cy=system-prompt-text-input]` | `textarea`, `maxlength=4000`, значение не в атрибуте → читать `el.value` |
| «Общий / Для модели» | `[data-cy=general-or-model-switch]` | тот же `el-switch`; `aria-checked=true` = «Для модели» |
| сброс карточки | `[data-cy=settings-card-reset-btn]` | в `tools` и `system-prompt` |

Особенности Element Plus, которые надо помнить в движке:

- **`el-switch`** — кликабельный `div.el-switch` (или `label.setting-item`), а `aria-checked` живёт на
  **скрытом `input.el-switch__input`** внутри. Поэтому у `toggle` `selector` = `… input.el-switch__input`
  (читать состояние), `click` = внешний `[data-cy=toggle-…]`/`.el-switch` (куда кликать). Если `click`
  не задан — кликаем по `selector.closest('.el-switch, [role=switch], button')`.
- **`el-select`** — не `<select>`: `div.el-select` → `.el-select__wrapper` (клик) → поповер
  `.el-select-dropdown` в `body` → `.el-select-dropdown__item` (у выбранного класс `is-selected`,
  у недоступного — `is-disabled`). `input[role=combobox]` внутри — readonly, писать в него бесполезно.
- **`el-textarea`** — обычный `<textarea class="el-textarea__inner">`, но значение ставится через
  нативный сеттер + `input`/`change` (`kind: textarea`, `fill`).
- **`data-cy`** — стабильные хуки самого Syntx (`toggle-…`, `model-filter-…`, `settings-card`), им и
  держаться; классы `el-*` — от Element Plus, тоже стабильны, но версионны.

## 3. Назначение в проекте и деградация

- В проекте: `project.selectorSet = "<id>"` (и `selectorSetRev` для справки) — назначается в карточке
  проекта: селект «Набор селекторов» + кнопки **«Редактировать»** (открывает редактор набора,
  изменения видны всем проектам с этим набором) и **«Создать свой»** (копия набора в свой, сразу
  назначается проекту).
- Проект без набора работает как раньше — на автоопределении; никаких ошибок.
- Поле `required`, но `selector` пуст или `×0` → это поле работает на автоопределении, в UI проекта
  жёлтая пометка «набор неполный». Остальные поля — как заданы.
- Ключи, которых движок не знает, ничего не ломают: они просто доступны протоколу/промптам.
- Набор можно «открепить» от проекта (селект «— нет —») — снова автоопределение.

**Миграция**: сейчас селекторы лежат в `bindings[projectId][].selectors` (`input`, `send`, `canvas`,
`user`, `assistant`, `model`, `modelOption`). При обновлении из них создаётся набор
`custom-<projectId>` (если у проекта были непустые селекторы) и назначается проекту:
`input→composer`, `send→send`, `canvas→messages`, `user→user`, `assistant→assistant`,
`model→{picker: model, value: model, item: modelOption}`, прочие ключи — как есть.
`bindings` остаются как список **страниц** проекта (URL), но без селекторов.

## 4. Настройки → «Селекторы»: библиотека наборов

- Список наборов: имя, `id`, число полей, `rev`, метка «встроенный/свой», отметка «используется
  проектами: N».
- Кнопки: **«Новый набор»**, «Дублировать», «Экспорт JSON» / «Импорт JSON», «Удалить» (встроенные
  не удаляются, только дублируются), «Проверить» — прогнать `probe` по всем полям на активной вкладке
  и показать `×N` по каждому.
- Редактор набора — таблица полей: `key`, `label`, `kind`, `selector`, `required`, `note`;
  строка добавляется кнопкой **«+ поле»** (пустые `key`/`selector` допустимы на время правки),
  удаляется крестиком; порядок — drag или стрелки. У каждого поля — кнопка-пикер: клик по элементу
  на странице подставляет CSS-селектор (как сейчас в `picker`).
- Для `kind: customSelect` редактор показывает таблицу уровней (`open`, `list`, `current`, `option`) + список `models`
  и кнопку «прочитать опции» (`probe mode:options`) ; для `toggle` — `selector` и `state`; для `tabs` — список `options`.
- Пустой `key` или дубль — ошибка валидации с подсветкой строки.

## 5. Мастер «Тестовый чат» — настройка набора руками ИИ

Самый простой способ собрать набор под незнакомый сервис: расширение открывает тестовый чат
в выбранном сервисе, даёт пользователю текст-инструкцию для ИИ, пользователь вставляет и отправляет,
дальше ИИ в ответе сам просит что ему нужно (разметку, проверку селектора, клик по элементу),
расширение эти просьбы исполняет и отвечает в тот же чат. Пользователь — руками и глазами: указывает
на элементы, жмёт «Отправить».

### 5.1 Вход

Настройки → Селекторы → набор → **«Настроить через тестовый чат»**. Мастер спрашивает:
1. **Где тестируем** — сервис: `Syntx`, `ChatGPT`, `Claude`, `Gemini`, «другой URL» (поле для адреса).
2. **С чего начать** — «весь набор сразу» (ИИ получает список известных ключей) или конкретный ключ
   (`composer`, `send`, …).

Открывается новая вкладка: сервис (новый чат, если поле `newChat` уже настроено; иначе — просто
стартовая страница сервиса) + панель мастера поверх (шаги 1…N, кнопки, лог).

### 5.2 Что делает мастер по шагам

1. **Инструкция для ИИ** (кнопка «Скопировать» / «Вставить в поле и отправить», если `composer` уже
   настроен — расширение вставит само и отправит):
   ```
   Ты помогаешь настроить расширение-помощник для этого чата. Пришли CSS-селекторы для полей:
   composer (поле ввода), send (кнопка отправки), messages (полотно), assistant (ответы ИИ).
   В конце ответа — блок:
   <<<syntx
   {"v":2,"run":"w1","turn":0,"ops":[{"op":"markup","target":"composer","depth":2}]}
   >>>
   Если селектор не проверен — сначала попроси разметку: {"op":"markup","target":"composer"}.
   Если нужен клик по элементу — {"op":"ask","pick":"send"}. Если всё проверил — {"op":"done"}.
   ```
   (Текст — редактируемый шаблон, лежит в настройках мастера.)
2. **Пользователь нажал «Отправить»** — ИИ отвечает. Расширение читает блок `<<<syntx … >>>`
   (тот же парсер, что и в v2) и показывает в панели мастера **запросы** списком:
   - `{"op":"markup","target":"composer","depth":2}` → кнопка **«Прислать разметку»**;
   - `{"op":"probe","selector":"textarea#prompt"}` → кнопка **«Проверить»** (сразу пишет `×1` / `×0`);
   - `{"op":"probe","selector":"button[data-family-picker]","mode":"options"}` → кнопка **«Прочитать опции»**
     (раскроет список, вернёт `options: ["Claude", …]`, закроет `Escape`); `mode:"state"` для тумблера → `on`/`off`;
   - `{"op":"bind","key":"composer","selector":"textarea#prompt"}` → кнопка **«Проверить и записать»**;
   - `{"op":"ask","pick":"send","text":"кликни кнопку отправки"}` → включает пикер, пользователь
     кликает элемент; расширение отвечает в чат уже готовой разметкой выбранного;
   - `{"op":"done"}` → шаг 6.
3. **«Прислать разметку»**: расширение читает DOM (цель — узел из `<<<syntx-page>>>` либо селектор,
   `depth`, лимит 4 КБ), вставляет в поле ввода и отправляет:
   ```
   <<<syntx-html gen="g12" of="composer">
   <textarea id="prompt-textarea" class="prosemirror" …>…</textarea>
   <<<end
   ```
   (блок читается ИИ глазами, человеку — понятен; маркер `<<<syntx-html` не пересекается с парсером
   `<<<syntx …`).
   Для цели, которой ещё нет на странице, — `markup` без `target`: мастер показывает карту узлов
   (`n<k>`) и пользователь щёлкает нужный узел уже через пикер.
4. **«Проверить и записать»**: расширение делает `document.querySelectorAll(selector)` → если `×1`,
   `×N` по списку — пишет в черновик набора `{key, selector, kind, by:"wizard", at, gen}`,
   показывает в панели; если `×0` — отвечает в чат «селектор не нашёлся, попроси разметку».
5. **Пользователь может указать элемент сам** — кнопка «Указать элемент» в панели: клик по странице →
   расширение шлёт в чат `picked: {"key":"answer","selector":"div[data-role=assistant]:last-child",
   "html":"…"}`, ИИ решает, какое это поле.
6. **`done`** (или кнопка «Готово»): итог — список полей черновика с `×N`; кнопки **«Проверить все»**,
   **«Сохранить набор»** (`rev++`, `updatedAt`, `by:"wizard"`), «Отмена» (черновик выбрасывается).

### 5.3 Правила мастера

- Работает с **черновиком**: набор меняется только по «Сохранить»; `rev` не растёт до этого.
- Все запросы ИИ — только из блока `<<<syntx … >>>`; обычный текст ИИ человеку не исполняется.
- `markup` — только чтение DOM, `probe`/`bind` — только чтение + запись поля; никаких кликов по
  странице, кроме пикера по `ask`. `bind` пишет только в `key` из списка набора либо в новый `key`
  из `bind.new`.
- За ход пользователя — ≤ 1 отправки в чат; вся сессия — ≤ 30 ходов, потом «мастер остановился».
- Если ИИ не прислал блок: панель подсказывает «нажмите «Прислать разметку» или «Указать элемент»».
- Один тестовый чат = один набор; чат можно переиспользовать (кнопка «Продолжить в этом чате»).

## 6. Связь с автоматическим `debug`-режимом

Тот же протокол и те же операции (`map` → `markup`/`inspect` → `probe` → `bind` → `close`), но без
человека в цикле: `debug` запускается после старта рабочего run'а, если `required`-поле не прошло
`probe`; `bind` пишет в **набор проекта** (`by:"debug"`, `gen`, `at`), `rev++` — немедленно. Мастер —
это тот же `debug`-run, только с панелью и пользователем; протокол один.

## 7. Хранение и синхронизация через GitHub-репозиторий

- **Local-first**: `chrome.storage.local` — `selectorSets` (список наборов), `projects[].selectorSet`,
  `github`. Без синка всё работает.
- **Синк** (необязателен): Настройки → «Синхронизация» — PAT (поле паролем), `owner/repo`, `branch`
  (по умолчанию `main`), `path` (по умолчанию `apps/extension/sets`); кнопки **«Сохранить в
  репозиторий»**, **«Загрузить из репозитория»**, **«Синхронизировать»**.
- Файлы — `<path>/<id>.json` + индекс `<path>/index.json` = `{"v":1,"sets":[{id,rev,updatedAt,sha}]}`;
  pull = один GET индекса, затем только изменившиеся; удалённый локально набор при синке шлёт DELETE.
- API — GitHub Contents через `fetch` из background: `GET/PUT/DELETE .../contents/{path}/...`;
  409/422 — конфликт: показать diff (`rev`/`updatedAt`) и спросить «локальный / удалённый / отмена».
- **Безопасность**: PAT только в `chrome.storage.local`, только в background (страница его не видит),
  в пушимые файлы не попадает, в UI замаскирован; совет — fine-grained `Contents: read/write` на один
  репозиторий. Лимиты: ≤ 100 наборов, ≤ 100 КБ на файл.

## 8. Открытые вопросы

1. Тянуть ли заодно библиотеку промптов (`run.prompts`) в репо — тем же синком, отдельным `prompts/`?
2. Синхронизация по расписанию (при старте браузера) или только по кнопке?
3. Нужен ли `chrome.storage.sync` для наборов (без токена) для переноса между устройствами — или
   только репо?

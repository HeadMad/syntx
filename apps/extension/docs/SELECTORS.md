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
  "rev": 5,
  "updatedAt": "2026-12-28T12:00:00Z",
  "fields": [
    { "key": "openSettings", "label": "Открыть настройки", "kind": "button", "selector": ".form-settings__gear" },
    { "key": "tabs", "label": "Вкладки настроек", "kind": "tabs", "options": [
        { "value": "prompt", "selector": ".settings-layout__tab:nth-child(1)" },
        { "value": "about",  "selector": ".settings-layout__tab:nth-child(2)" } ] },

    { "key": "composer", "label": "Поле ввода",      "kind": "textarea", "selector": "textarea[data-cy=chat-input-prompt]", "required": true },
    { "key": "send",     "label": "Отправить",       "kind": "button",   "selector": "button.send-actions__send[data-cy=chat-input-send-btn]", "required": true },
    { "key": "stop",     "label": "Остановить",      "kind": "button",   "selector": "button.send-actions__stop[data-cy=chat-input-stop-btn]",
      "note": "видна только во время генерации; готовность ввода = stop отсутствует и send aria-disabled=false" },
    { "key": "attach",   "label": "Вложения",        "kind": "button",   "selector": ".upload-actions input[type=file]" },
    { "key": "messages", "label": "Полотно чата",    "kind": "list",     "selector": ".chat-message", "required": true },
    { "key": "assistant","label": "Ответы ИИ",       "kind": "list",     "selector": ".chat-message[data-is-bot=\"true\"]", "required": true },
    { "key": "user",     "label": "Сообщения юзера", "kind": "list",     "selector": ".chat-message[data-is-bot=\"false\"]" },
    { "key": "answer",   "label": "Ответ ИИ (текст)", "kind": "block",   "selector": "[data-cy=bot-message-text]" },
    { "key": "userText", "label": "Текст юзера",     "kind": "text",     "selector": "[data-cy=user-message-text-item]" },

    { "key": "model", "label": "Модель", "kind": "customSelect", "levels": [
        { "open": "[data-cy=ai-select-dialog-dropdown-menu] .el-select__wrapper",
          "item": ".el-select-dropdown__item[role=option]",
          "option": { "by": "attr", "attr": "data-cy", "value": "ai-claude" },
          "current": "[data-cy=ai-select-dialog-dropdown-menu] .dialog-ai-select__option-label" },
        { "open": "[data-cy=model-select-value]",
          "list": "[data-cy=model-select-list]",
          "item": "button.model-select__item",
          "option": { "by": "text", "value": "{{model}}" },
          "current": "[data-cy=model-select-value] .model-select__value-label" }
      ], "models": ["Claude Haiku 5.5", "Claude Sonnet 5.6"], "wait": 600,
      "note": "уровень 1 — семейство: data-cy=ai-claude|ai-chatgpt|ai-gemini|ai-grok|ai-deepseek|ai-perplexity|ai-qwen|ai-zai|ai-kimi; уровень 2 — пресет: button.model-select__item, вариант {{model}} = имя модели; data-cy — слаг (model-select-item-claude-haiku-5-5)" },

    { "key": "modelFilter", "label": "Фильтр моделей", "kind": "toggle",
      "selector": "[data-cy=model-filter]", "state": "class", "stateOn": "model-filter--open",
      "click": "[data-cy=model-filter-toggle]" },
    { "key": "freeChip",  "label": "Только бесплатные",  "kind": "chip", "selector": "[data-cy=model-filter-free]" },
    { "key": "lvl1",      "label": "Скорость: низкая",   "kind": "chip", "selector": "[data-cy=model-filter-level-1]" },
    { "key": "lvl2",      "label": "Скорость: средняя",  "kind": "chip", "selector": "[data-cy=model-filter-level-2]" },
    { "key": "lvl3",      "label": "Скорость: высокая",  "kind": "chip", "selector": "[data-cy=model-filter-level-3]" },
    { "key": "lvl4",      "label": "Скорость: максимум", "kind": "chip", "selector": "[data-cy=model-filter-level-4]" },
    { "key": "filterReset","label": "Сбросить фильтр",    "kind": "button", "selector": "[data-cy=model-filter-reset]" },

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
    { "key": "deepResearch", "label": "Deep research",  "kind": "toggle",
      "selector": "[data-cy=toggle-llm-deep-research] input.el-switch__input", "state": "aria-checked",
      "click": "[data-cy=toggle-llm-deep-research]" },

    { "key": "sysPromptOn", "label": "Системный промпт вкл", "kind": "toggle",
      "selector": "[data-cy=system-prompt-switch] input.el-switch__input", "state": "aria-checked" },
    { "key": "sysPrompt",   "label": "Системный промпт", "kind": "textarea",
      "selector": "[data-cy=system-prompt-text-input]" },
    { "key": "sysScope",    "label": "Промпт: Для модели", "kind": "toggle",
      "selector": "[data-cy=general-or-model-switch] input.el-switch__input", "state": "aria-checked",
      "note": "on = «Для модели», off = «Общий»" },

    { "key": "resetAll",  "label": "Сбросить все настройки чата", "kind": "button", "selector": "[data-cy=reset-chat-settings-btn]" },
    { "key": "expandAll", "label": "Открыть все карточки",        "kind": "button", "selector": "[data-cy=hide-all-chat-settings-btn]",
      "note": "кнопка подписана «Открыть все»" },
    { "key": "confirm",   "label": "Подтвердить (модалка)",       "kind": "button", "selector": ".settings-dialog__confirm",
      "note": "необязательна: выбор применяется сразу; на широком экране кнопки нет вообще" },
    { "key": "closeDlg",  "label": "Закрыть настройки",           "kind": "button", "selector": ".settings-dialog__close" }
  ],
  "extract": { "anchors": [".chat-content__wrapper", ".settings-layout", ".settings-dialog", "main"], "depth": 4 },
  "caps": { "prune": ["truncate"], "attach": ".upload-actions input[type=file]" }
}
```

Поля набора:

| поле | смысл |
|---|---|
| `key` | имя, `[a-z][a-zA-Z0-9_]{1,23}`, уникально в наборе; на него ссылаются протокол и промпты (`{{field.price}}`) |
| `label` | человеческое название в редакторе |
| `kind` | `input \| textarea \| contenteditable \| button \| list \| block \| text \| **customSelect** \| **native** \| toggle \| **chip** \| tabs \| custom` |
| `selector` | CSS-селектор; для `customSelect` — `levels[]`, для `native` — `<select>`, для `toggle` — сам переключатель, для `tabs` — `options[]` (см. §2.1) |
| `required` | без него работа проекта деградирует (см. §3) |
| `multi` | список (несколько узлов), по умолчанию для `list` |
| `note` | подсказка человеку и ИИ, что это за поле |
| `root` | (у набора, необязательно) область поиска полей: `document.querySelector(root)`, иначе весь документ. У Syntx **не задаём**: настройки живут то в `.settings-dialog` (модалка), то в `.settings-layout` (сайдбар) |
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

**`chip` — кнопка-чипс с классом-состоянием.** Клик переключает; нажатое состояние —
класс `is-active` (переопределяется `stateOn`), читается по тому же `selector`. Используется
для мультифильтров (`.model-filter__chip`).

**Последний уровень.** Уровни `select` идут по порядку; в **последнем** уровне `option.value`
(или `option.selector` у `template`) получает подставленное имя выбранной модели — `{{model}}`
(например `{"by":"text","value":"{{model}}"}`). На промежуточных уровнях — фиксированное значение
(`{"by":"attr","attr":"data-cy","value":"ai-claude"}`). Опции, где `option.value` равен самому
`{{model}}`, не нужен слаг: `by:"text"` сравнивает нормализованный текст опции с именем модели.
Запасной путь для Syntx — `data-cy` у пресетов равен слагу имени (`Claude Haiku 5.5` →
`model-select-item-claude-haiku-5-5`, регистр низа, точка/пробел → `-`), но у версионированных
моделей слаг содержит дату (`claude-haiku-4-5-20251001`), поэтому основной матч — `by:"text"`.
Свободные/платные не путать: бесплатные помечены `[data-cy=model-free]` внутри опции.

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

### 2.2 Реальная разметка Syntx (снята с `syntx.ai/ru/tool`, 2026-12-28)

Настройки существуют в **двух видах**, поля внутри — те же самые:

- **широкий экран — сайдбар** `.chat-layout__settings > .settings > .settings-layout`: вкладки
  `.settings-layout__tab` («Промпт» / «О модели», активная — `--active`), карточки-аккордеоны
  `[data-cy=settings-card]` (в снятой разметке **свёрнуты**: `.settings-card__body` без `--open`),
  внизу `[data-cy=reset-chat-settings-btn]` («Сбросить все») и `[data-cy=hide-all-chat-settings-btn]`
  («Открыть все»). Композер `.chat-input` живёт **прямо в панели настроек**.
- **узкий экран — модалка** `.settings-dialog`: фильтр моделей, выбор модели, те же карточки
  (открыты: `--open`), закрытие `.settings-dialog__close`, внизу `.settings-dialog__confirm`
  («Подтвердить»).

**Свёрнутая карточка** прячет содержимое через `display: none`: `[data-cy=toggle-llm-…]` в DOM есть,
но кликнуть нельзя. Правило движка: если поле ищется внутри `.settings-card__body` без `--open` —
сначала клик по `[data-cy=settings-card-header]` этой карточки (или по «Открыть все»), потом работать.

| что | селектор | примечание |
|---|---|---|
| настройки (сайдбар) | `.settings-layout` | широкий экран |
| настройки (модалка) | `.settings-dialog` | узкий экран |
| вкладки | `.settings-layout__tab`, активная `--active` | 1-я «Промпт», 2-я «О модели» |
| карточка | `[data-cy=settings-card]` + `settings-card--group-capabilities` / `-tools` / `-system-prompt` / `-about` | раскрыть — клик по `[data-cy=settings-card-header]` |
| «Сбросить все» | `[data-cy=reset-chat-settings-btn]` | сайдбар, сбрасывает все настройки чата |
| «Открыть все» | `[data-cy=hide-all-chat-settings-btn]` | раскрывает все карточки |
| закрыть модалку | `.settings-dialog__close` | |
| подтвердить | `.settings-dialog__confirm` | **необязательно**, см. ниже |
| фильтр моделей (раскрыт) | `[data-cy=model-filter]` + класс `model-filter--open` | триггер `[data-cy=model-filter-toggle]` |
| чипы фильтра | `[data-cy=model-filter-free]`, `[data-cy=model-filter-level-1…4]` | `button.model-filter__chip`, нажатый — класс **`is-active`**, `kind: chip` |
| сброс фильтра | `[data-cy=model-filter-reset]` | `disabled`, когда сбрасывать нечего |
| **семейство модели** | `[data-cy=ai-select-dialog-dropdown-menu]` (Element Plus `el-select`) | клик по `.el-select__wrapper`, значение — `.dialog-ai-select__option-label` |
| **поповер семейств** | `.el-popper.model-dropdown-popper.ai-select-popper` → `.el-select-dropdown` → `ul.el-select-dropdown__list[role=listbox]` | **телепорт в `body`**; закрытый поповер висит в DOM с `display: none` и `aria-hidden="true"` — брать только видимый |
| опции семейств | `li.el-select-dropdown__item[role=option]` | `data-cy="ai-claude" \| ai-chatgpt \| ai-gemini \| ai-grok \| ai-deepseek \| ai-perplexity \| ai-qwen \| ai-zai \| ai-kimi`; подпись — `.ai-select__option-label`; выбранная — `.is-selected` |
| **пресет модели** | `[data-cy=model-select-value]` (`button.model-select__value`) | значение — `.model-select__value-label`; список пресетов — `.el-popper.model-select-popper` (`position: fixed`, телепорт в `body`, открытый `aria-hidden="false"`, закрытый `display: none`) → `.model-select__list[data-cy=model-select-list]` |
| опции пресетов | `button.model-select__item[data-cy="model-select-item-<слаг>"]` | имя — `.model-select__item-label`, выбранная — `.model-select__item--selected`, бесплатная — `[data-cy=model-free]`, рейтинг — `[data-cy=model-performance]` (`.performance__dot--filled` × 1…4); матчить по тексту опции = имени модели |
| слаги пресетов Claude | `claude-fable-5-2`, `claude-opus-5-6`, `claude-sonnet-5-6`, `claude-fable-5-1`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` (беспл., выбран по умолч.), `claude-fable-5`, `claude-sonnet-5`, `claude-opus-5`, `claude-opus-4-8`, `claude-opus-4-7`, `claude-opus-4-6`, `claude-sonnet-4-6`, `claude-haiku-4-5-20251001` (беспл.) | дата в слаге только у `haiku-4-5` — ещё довод матчить `by:"text"` |
| тумблеры «Возможности» | `[data-cy=toggle-llm-capability-thinking]`, `…-planning` | состояние — `input.el-switch__input[aria-checked]`, класс `is-checked` на `.el-switch` |
| тумблеры «Инструменты» | `[data-cy=toggle-llm-tool-search]`, `-code`, `-shell`, `-files`, `-charts` | то же; `shell` и `files` в снятом состоянии включены |
| «Deep research» | `[data-cy=toggle-llm-deep-research]` | тот же `el-switch`, лежит в композере |
| тумблер «Системный промпт» | `[data-cy=system-prompt-switch]` | `input.el-switch__input[aria-checked]` |
| текст системного промпта | `[data-cy=system-prompt-text-input]` | `textarea`, `maxlength=4000`, значение не в атрибуте → читать `el.value` |
| «Общий / Для модели» | `[data-cy=general-or-model-switch]` | тот же `el-switch`; `aria-checked=true` = «Для модели» |
| сброс карточки | `[data-cy=settings-card-reset-btn]` | в `tools` и `system-prompt` |

**Про «Подтвердить».** Кнопка есть только в модалке; на широком экране её нет, а в модалке выбор
применяется **сразу** — «Подтвердить» просто закрывает диалог. Поэтому `confirm` — опциональное поле,
и движок **не должен** ждать подтверждения: критерий успеха — `current` в уровне `customSelect`
или `state` у `toggle` (и далее проверка, что значение на странице изменилось).

### 2.3 Разметка чата Syntx

| что | селектор | примечание |
|---|---|---|
| лента | `.chat-content__wrapper` | |
| сообщение | `.chat-message[data-id][data-is-bot="true\|false"]` | `data-is-bot` — кто автор |
| сообщение юзера | `.chat-message__item--right` | текст `[data-cy=user-message-text-item]` → `.default-message__markdown`; кнопки `[data-cy=user-message-copy-btn]`, `[data-cy=user-message-delete-btn]` |
| ответ ИИ | `.bot-text-message.chat-message__item--left` | тело `[data-cy=bot-message-text]` (`.markdown-renderer.html-content`) |
| **конец генерации** | нет `[data-cy=chat-input-stop-btn]` **и** есть `[data-cy=chat-input-send-btn]` | дубль-признак: `.bot-text-message[processing="false"]`; пока идёт — `processing="true"`, send скрыт, показан stop |
| **можно отправлять** | `[data-cy=chat-input-send-btn]:not(.is-disabled)` / `aria-disabled="false"` | проверять перед `fill`/клик по `send`; ждать, пока stop исчезнет |
| блоки инструментов | `.message-block[data-cy=tool-call-block][data-tool=run_shell]`, `[data-cy=file-block]` | внутри `pwd; ls -a`, заголовки «Shell» / «Чтение файла», статус `_done` |
| действия над ответом | `[data-cy=bot-message-copy-btn]`, `[data-cy=bot-message-favorite-btn]`, `[data-cy=bot-message-dropdown-btn]` | удаление — в дропдауне: `[data-cy=bot-message-dropdown-delete-btn]` (два клика) |
| время | `.bot-message-action-bar__timestamp`, `.default-message__created-at` | |
| поле ввода | `textarea[data-cy=chat-input-prompt]` | `textarea.textarea-input`, placeholder «Напишите ваш промпт...»; значение приходит и в атрибуте `value` |
| отправить | `button.send-actions__send[data-cy=chat-input-send-btn]` | `aria-disabled="false"`, когда можно отправлять; во время генерации **скрыт** (вместо него — «стоп») |
| стоп | `button.send-actions__stop[data-cy=chat-input-stop-btn]` | виден только во время генерации; клик -&gt; остановить |
| вложения | `.upload-actions input[type=file]` | `data-cy="upload-files-btn:20"` — **динамический суффикс**, не использовать |
| голос | `[data-cy=start-voice-recording-btn]` | |
| лимит | `[data-cy=limit-tag-btn]` | кольцо прогресса `el-progress--circle` |
| шестерёнка | `.form-settings__gear` | открывает настройки (модалка/сайдбар) |
| «Назад»/выход из настроек | `.settings-footer-back__button` | внутри модалки, в сайдбаре не нужен |

### 2.4 Стандартные значения в настройках проекта

Разметка Syntx из §2.2–2.3 зашита как **стандартный набор** — `apps/extension/src/selectors.js` (`DEFAULT_SELECTORS`):

| Поле настроек | Стандартный селектор |
|---|---|
| `input` — поле ввода | `textarea[data-cy=chat-input-prompt]` |
| `send` — кнопка отправки | `button.send-actions__send[data-cy=chat-input-send-btn]` |
| `canvas` — полотно чата | `.chat-content__wrapper` |
| `user` — сообщения пользователя | `.chat-message[data-is-bot="false"]` |
| `assistant` — ответы ИИ | `.chat-message[data-is-bot="true"]` |
| `model` — переключатель модели | `[data-cy=model-select-value]` |
| `modelOption` — опции списка моделей | `button.model-select__item` |
| `message` — сообщения (общий) | пусто, необязательное |

Правила: набор применяется к **каждому проекту** — `normalizeSelectors`/`resolveBinding` в `background.js`
подставляют стандарт вместо пустого поля, поэтому content script всегда получает готовые значения; новый биндинг
создаётся сразу заполненным (`defaultSelectors()` в `app.js`); в полях вкладки «Селекторы» показывается записанное
значение, а если оно пустое — стандартное (`DEFAULT_SELECTORS` в `settings.js`). Переписать поле можно для
конкретного проекта: сохранённое значение важнее стандартного, очистка поля возвращает стандарт.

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

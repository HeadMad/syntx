# {{PROJECT_NAME}}

{{PROJECT_IDEA}}

Сейчас создаём базу репозитория. Репозиторий: {{VISIBILITY}}. Деплой: {{DEPLOY}}.

```text
GITHUB_REPO      = {{GITHUB_REPO}}
GITHUB_LOGIN     = {{GITHUB_LOGIN}}
GITHUB_TOKEN     = {{GITHUB_TOKEN_VAR}} — лежит в .env, не коммитить и не печатать в чат
ПРАВА_PAT        = {{GITHUB_PAT_SHORT}}
ТЕМА_ПРОЕКТА     = {{PROJECT_TOPIC}}
СТЕК             = {{STACK}}
СБОРКА           = {{BUILD}}
ХРАНЕНИЕ         = {{STORAGE}}
ЯЗЫК_ИНТЕРФЕЙСА  = {{UI_LANG}}
ДЕПЛОЙ           = {{DEPLOY}}
ДОСТУП_К_ТОКЕНУ  = {{GITHUB_ACCESS}}
{{#if DEPLOY_VPS}}
VPS_HOST         = {{VPS_HOST}}
VPS_USER         = {{VPS_USER}}
VPS_PORT         = {{VPS_PORT}}
VPS_PATH         = {{VPS_PATH}}
VPS_AUTH         = {{VPS_AUTH}}
{{/if}}
СТИЛЬ            = {{STYLE}}
ДОП_ТРЕБОВАНИЯ   = {{EXTRA}}
```

---

{{#if HAS_SKILLS}}
## Навыки (skills)

Подключи и используй эти навыки — инструкции лежат в их `SKILL.md`:

{{SKILLS_LIST}}

{{/if}}

## 0. Роль и миссия

Ты — Senior Frontend Engineer и архитектор. Твоя задача — **не написать фичу**, а построить каркас репозитория: слоистую атомарную архитектуру, контракты модулей, машиночитаемую «вторую память» в `.ai/`, протокол работы агента в `CLAUDE.md`, документацию в `docs/` и рабочее подключение к GitHub.

Проект — на усмотрение из «Вводных». Всё, что ниже, задаёт **форму**, а не содержание: тема, домен, сущности и UI ты придумываешь сам, но обязан уложить их в описанные правила без исключений.

Работай итеративно, коммить осмысленными шагами, в конце — `git push`.

---

## 1. Definition of Done

Репозиторий считается готовым, когда:

1. Приложение собирается (`{{BUILD}} run build`) и проходит проверку типов (`{{BUILD}} run check`) без ошибок.
2. Существует ровно 6 слоёв (`js`, `state`, `ui`, `features`, `widgets`, `pages`) + `routes`, и **ни один** импорт не нарушает направление зависимостей.
3. Каждый модуль — отдельная папка из трёх файлов: реализация, `<Name>.schema.json`, `index.js`.
4. `{{BUILD}} run ai:sync` генерирует `.ai/MAP.md` и падает с ненулевым кодом, если найден модуль без `index.js` или без схемы.
5. `CLAUDE.md` содержит протокол экономии контекста и правила слоёв.
6. `.ai/STATE.md` актуален, `.ai/MAP.md` сгенерирован, `docs/` заполнен.
7. `.env` в `.gitignore`, токен не попал ни в один коммит, `git log` чистый.
8. Есть рабочий демо-сценарий: 2–3 фичи, собранные из модулей всех слоёв, чтобы архитектура была проверена на практике, а не только объявлена.

---

## 2. Незыблемые принципы

- **Один модуль = одна папка = одна ответственность.** Никаких «общих» файлов, куда сваливаются разнородные хелперы.
- **Контракт раньше реализации.** Сначала `<Name>.schema.json` (что модуль обещает наружу), потом код (как он это делает).
- **Нижние слои не знают о верхних.** Импорт идёт только вниз и только через barrel `index.js`.
- **Соседи по слою не импортируют друг друга напрямую.** Если двум `ui`-компонентам нужен общий примитив — он выделяется в отдельный модуль ниже или в `js`.
- **Память — часть кода.** `.ai/STATE.md` и `.ai/MAP.md` обновляются в том же коммите, что и изменения, а не «потом».
- **Маленькие коммиты с внятным сообщением.** Один коммит = одно логическое изменение.

---

## 3. Слои и направление зависимостей

```
src/lib/js/                  чистые функции и данные, без Svelte и без DOM
src/lib/svelte/state/        стор-модули (.svelte.js), руны, персистентность
src/lib/svelte/ui/           презентационные примитивы (кнопка, поле, модалка)
src/lib/svelte/features/     составные блоки с логикой (форма, список, панель)
src/lib/svelte/widgets/      сборка фич в самостоятельные области экрана
src/lib/svelte/pages/        экраны целиком, без знания о роутере
src/routes/                  SvelteKit: только сборка страниц и метаданные
```

Правила:

- Разрешено импортировать **только вниз**: `pages → widgets → features → ui → state → js`.
- Запрещено: `js → state`, `ui → features`, любой импорт «вверх», любой `import` из `../SiblingX/SiblingX.svelte` внутри одного слоя.
- Импорт всегда по алиасу слоя (`$lib/...`), а не по относительному пути через слои.
- `routes/` — тонкий: `<Page />` + `export const prerender = true` + SEO. Никакой бизнес-логики.
- Модуль `js` не импортирует Svelte вообще. Если появилось желание — значит, логика принадлежит `state`.

Ориентиры (не копировать, а сверяться):

- Feature-Sliced Design — слои, слайсы, сегменты, правила публичного API: <https://feature-sliced.design/>
- Документация FSD (репозиторий): <https://github.com/feature-sliced/documentation>
- Atomic Design, Брэд Фрост — атомы/молекулы/организмы: <https://atomicdesign.bradfrost.com/>
- Bulletproof React — структура папок и границы модулей: <https://github.com/alan2207/bulletproof-react>

---

## 4. Анатомия атомарного модуля

Каждая папка обязана содержать ровно это:

```
src/lib/svelte/ui/UiField/
├── UiField.svelte            # реализация
├── UiField.schema.json       # контракт: props, события, зависимости
└── index.js                  # barrel: единственная публичная точка входа
```

Для не-Svelte модулей — `<name>.js` или `<name>.svelte.js` (для сторов) вместо `.svelte`.

`index.js` — всегда короткий реэкспорт, никакой логики:

```js
// компонент
export { default } from './UiField.svelte';

// стор-синглтон
import createUiState from './uiState.svelte.js';
export const uiState = createUiState();
export default uiState;

// чистая утилита с несколькими экспортами
export { formatDuration, formatNumber } from './format.js';
```

Правила схемы:

- `description` — **одно осмысленное предложение**: именно оно попадает в `.ai/MAP.md` и читается агентом вместо кода.
- `props` — полный список с `type`, `required`, `defaultValue`, `isBindable` (для `$bindable`).
- `stores`/`methods` — для модулей состояния: публичные методы и их сигнатуры.
- `imports` — список модулей, от которых зависит этот. По нему проверяются границы слоёв.
- Схема обновляется **в том же коммите**, что и изменение публичного API. Расхождение схемы и кода — баг сборки.

Шаблон `<Name>.schema.json`:

```json
{
  "name": "UiField",
  "type": "component",
  "svelteVersion": 5,
  "description": "Form field with label, hint and bindable value",
  "imports": [],
  "props": [
    { "name": "label", "type": "string", "required": false, "defaultValue": "''" },
    { "name": "value", "type": "string", "required": false, "defaultValue": "''", "isBindable": true },
    { "name": "disabled", "type": "boolean", "required": false, "defaultValue": false },
    { "name": "oninput", "type": "function|null", "required": false }
  ]
}
```

---

## 5. Вторая память `.ai/`

Это не документация для людей, а **рабочая память агента**: два файла, которые читаются в начале каждой сессии вместо исследования репозитория.

### `.ai/STATE.md` — ≤ 25 строк, перезаписывается каждую задачу

```md
# AI State

## Сделано (последняя задача)
- <2–4 пункта: что именно изменилось и почему так>
- <подводные камни, которые всплыли и были обойдены>

## Изменённые файлы
- <путь>
- <путь>

## Проверка
- `{{BUILD}} run check`: <N errors, M warnings — какие именно, если новые>

## Следующий шаг
- <одна конкретная задача, с которой можно начать новый чат>
```

Требования к `STATE.md`:

- Всегда актуален на момент пуша. Устаревший `STATE.md` хуже отсутствующего.
- Пишется для человека, который **не видел** этого чата: без «как обсуждали выше».
- Не перерастает 25 строк — история живёт в `git log`, не здесь.

### `.ai/MAP.md` — автогенерация, руками не правится

Карта всех модулей по слоям, по строке на модуль:

```md
<!-- Auto-generated by {{BUILD}} run ai:sync. Do not edit manually. -->

## src/lib/svelte/ui/
- `UiField/` (`UiField.svelte`) — Form field with label, hint and bindable value
- `UiModal/` (`UiModal.svelte`) — Centered dialog with backdrop and focus trap

## src/routes/
- `/settings` — Settings screen assembled from widgets
```

Первая строка каждого модуля в исходнике — комментарий-описание, если схемы ещё нет: `/** ... */` для `.svelte`/`.js`, `// ...` для остальных.

Ссылки по теме «память агента»:

- Конвенция `AGENTS.md` для инструкций репозитория агенту: <https://agents.md/>
- Про `CLAUDE.md` и файлы памяти: <https://docs.anthropic.com/en/docs/claude-code>
- Conventional Commits — формат сообщений: <https://www.conventionalcommits.org/>
- Keep a Changelog — формат истории: <https://keepachangelog.com/>

---

## 6. Генератор `.ai/MAP.md` — `scripts/ai-sync.js`

Напиши этот файл (Node, ESM, без зависимостей). Он должен:

1. Обойти все слои из списка `LAYERS`.
2. Для каждого модуля проверить наличие `index.js` и `*.schema.json`; при отсутствии — записать путь в `warnings`.
3. Взять описание: сначала `description` из схемы, затем первый комментарий из главного файла, затем имя модуля.
4. Определить главный файл: `<Name>.svelte` → `<name>.svelte.js` → `<name>.js` → первый найденный.
5. Сгенерировать `.ai/MAP.md` с заголовком-предупреждением и секциями по слоям.
6. Вывести в консоль `✅ все модули валидны` или список нарушителей и **завершиться с кодом 1**, если нарушения есть.

Каркас:

```js
import fs from 'fs';
import path from 'path';

const LAYERS = [
  'src/lib/js',
  'src/lib/svelte/state',
  'src/lib/svelte/ui',
  'src/lib/svelte/features',
  'src/lib/svelte/widgets',
  'src/lib/svelte/pages',
];
const ROUTES = 'src/routes';
const MAX_DESC = Number(process.env.MAP_DESC_MAX) || 80;
const warnings = [];

/** Первое предложение, обрезанное по последнему пробелу до MAX_DESC, без висячих предлогов. */
function shortText(raw) {
  if (!raw) return '';
  const whole = String(raw).replace(/\s+/g, ' ').trim();
  const stop = whole.search(/[.!?](\s|$)/);
  let text = (stop > 0 ? whole.slice(0, stop) : whole).trim();
  if (text.length > MAX_DESC) {
    const cut = text.slice(0, MAX_DESC);
    const space = cut.lastIndexOf(' ');
    text = space > 20 ? cut.slice(0, space) : cut;
  }
  const DANGLING = /(?:^|\s)(и|в|во|на|по|из|за|от|до|с|со|к|ко|о|об|для|при|как|что|или|а|но|of|to|in|for|with|and|or|the)$/i;
  while (DANGLING.test(text) && text.includes(' ')) text = text.slice(0, text.lastIndexOf(' ')).trim();
  return text.replace(/[\s,;:—–-]+$/, '').trim();
}

function commentFirstLine(content) {
  const block = content.match(/^\s*\/\*\*\s*\n\s*\*\s*(.+)/);
  if (block) return block[1];
  const line = content.match(/^\s*\/\/\s*(.+)/m);
  return line ? line[1] : '';
}

function filesOf(dir) {
  try { return fs.readdirSync(dir).sort(); } catch { return []; }
}

/** Схема важнее комментария: она — контракт. */
function describe(dir, name) {
  for (const file of filesOf(dir)) {
    if (!file.endsWith('.schema.json')) continue;
    try {
      const text = shortText(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).description);
      if (text) return text;
    } catch { /* битая схема — идём дальше */ }
  }
  for (const file of filesOf(dir)) {
    if (file === 'index.js' || (!file.endsWith('.js') && !file.endsWith('.svelte'))) continue;
    const text = shortText(commentFirstLine(fs.readFileSync(path.join(dir, file), 'utf8')));
    if (text) return text;
  }
  return name;
}

function mainFile(dir, name) {
  const files = filesOf(dir).filter((f) => !f.endsWith('.schema.json') && f !== 'index.js');
  if (!files.length) return '';
  const base = (f) => f.replace(/\.svelte\.js$/, '').replace(/\.svelte$/, '').replace(/\.js$/, '').toLowerCase();
  const byName = files.find((f) => base(f) === name.toLowerCase());
  if (byName) return byName;
  return files.find((f) => f.endsWith('.svelte')) || files.find((f) => f.endsWith('.js')) || files[0];
}

const sections = [];

for (const layer of LAYERS) {
  if (!fs.existsSync(layer)) continue;
  const lines = [];
  const entries = fs.readdirSync(layer, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    const dir = `${layer}/${entry.name}`;
    const modFiles = filesOf(dir);
    const hasIndex = modFiles.includes('index.js');
    const hasSchema = modFiles.some((f) => f.endsWith('.schema.json'));
    if (!hasIndex || !hasSchema) warnings.push(dir);
    lines.push(`- \`${entry.name}/\` (\`${mainFile(dir, entry.name)}\`) — ${describe(dir, entry.name)}`);
  }
  if (lines.length) sections.push(`## ${layer}/\n${lines.join('\n')}`);
}

const routes = fs.existsSync(ROUTES) ? fs.readdirSync(ROUTES, { withFileTypes: true }).filter((e) => e.isDirectory()) : [];
if (routes.length) {
  sections.push(`## ${ROUTES}/\n${routes.map((r) => `- \`/${r.name}\``).join('\n')}`);
}

fs.mkdirSync('.ai', { recursive: true });
fs.writeFileSync('.ai/MAP.md', `<!-- Auto-generated by {{BUILD}} run ai:sync. Do not edit manually. -->\n\n${sections.join('\n\n')}\n`);

if (warnings.length) {
  console.error('⚠️ [AI-SYNC] Нарушения структуры (нужны index.js и .schema.json):');
  warnings.forEach((w) => console.error(`  - ${w}`));
  process.exit(1);
}
console.log(`✅ [AI-SYNC] Модули валидны. .ai/MAP.md обновлён.`);
```

Подключение в `package.json`:

```json
{
  "scripts": {
    "dev": "vite dev",
    "build": "vite build",
    "preview": "vite preview",
    "check": "svelte-kit sync && svelte-check --tsconfig ./jsconfig.json",
    "ai:sync": "node scripts/ai-sync.js"
  }
}
```

---

## 7. `CLAUDE.md` — протокол агента в корне репозитория

Содержание (подстрой под стек, структуру не меняй):

```md
# CLAUDE.md — протокол работы агента

## 1. Экономия контекста (критично)
- Старт сессии: читать ТОЛЬКО `CLAUDE.md`, `.ai/STATE.md`, `.ai/MAP.md`.
- Не запускать `find`, `ls -R`, не читать lock-файлы и `static/`.
- Контрактный подход: понимать соседние модули по `*.schema.json`, а не по исходникам.
- Исходник открывать только для тех 1–3 файлов, которые правишь сейчас.
- Docs читать по одному и только по теме задачи.
- Логи команд обрезать: `{{BUILD}} run check | tail -n 20`.

## 2. Атомарная архитектура
- Поток слоёв: `js` → `state` → `ui` → `features` → `widgets` → `pages` → `routes`.
- Только вниз, только через barrel `index.js` нижнего слоя.
- Соседи по слою друг друга не импортируют.
- Каждый модуль: папка + реализация + `<Name>.schema.json` + `index.js`.
- Меняешь публичный API — обнови схему в том же коммите.

## 3. Правила стека
- Только руны Svelte 5: `$state`, `$derived`, `$effect`, `$props()`, `$bindable()`. Никакого `export let`, `$:`, `createEventDispatcher`.
- Статика через `base` из `$app/paths`, без корневых путей.
- Данные только в `localStorage` через слой `state`; сетевых вызовов не добавлять.

## 4. Завершение задачи
- `{{BUILD}} run ai:sync && {{BUILD}} run check | tail -n 20`.
- Проверить `git status`: `.env` не в индексе.
- Обновить `.ai/STATE.md` (≤ 25 строк).
- `git commit` + `git push`. В ответ — краткий отчёт и хеш коммита.
```

---

## 8. `docs/` — документация для людей

Минимальный набор, по файлу на тему, открывается выборочно:

- `ARCHITECTURE.md` — слои, границы, примеры «правильно/неправильно», как добавить модуль.
- `CONTRIBUTING.md` — как создать модуль за 4 шага, как обновить схему, как коммитить.
- `DATA.md` — модель данных, версия схемы хранения, миграции.
- `STYLING.md` — токены (`--sp-*`, `--fs-*`, `--r-*`), темы, запрет магических чисел.
- `TESTING.md` — что тестируем, что нет, чем.

---

## 9. Git, GitHub, безопасность

### 9.1 Доступ к GitHub

- Репозиторий: `{{GITHUB_REPO}}`, владелец — `{{GITHUB_LOGIN}}`, видимость: {{VISIBILITY}}.
- Токен: переменная окружения `{{GITHUB_TOKEN_VAR}}`, лежит в `.env` (файл в `.gitignore`).
  В чат, в коммиты и в `.git/config` токен не попадает — только одноразовый заголовок на `git push`.
- Способ доступа: {{GITHUB_ACCESS}}.

Права, которые должны быть у fine-grained PAT (выдаются на один репозиторий):

{{GITHUB_PAT_SCOPES}}

Если прав не хватает — не пытайся обойти ограничение: напиши в чат, каких именно прав не хватает, и остановись (`STOP_HUMAN`).

### 9.2 Пуш и коммиты

1. Первым делом: создать `.env` c `{{GITHUB_TOKEN_VAR}}` и `GITHUB_REPO`, **сразу добавить `.env` в `.gitignore`**.
2. Токен никогда не пишется в `.git/config`, не коммитится, не печатается в чат.
3. Пуш — с одноразовым заголовком, токен берётся из окружения:

```bash
set -a; . ./.env; set +a
git -c http.extraheader="Authorization: Basic $(printf 'x-access-token:%s' "${{GITHUB_TOKEN_VAR}}" | base64 -w0)" push origin main
```

4. `.gitignore` минимум: `node_modules/`, `.svelte-kit/`, `build/`, `.env`, `.env.*`, `!.env.example`, `*.log`, `.DS_Store`.
5. Рядом — `.env.example` с пустыми значениями: так новый участник знает, что нужно.
6. Сообщения коммитов — Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`).

{{#if DEPLOY_PAGES}}
### 9.3 Деплой на GitHub Pages

- Сборка статики через `adapter-static`, публикация — GitHub Actions (`actions/deploy-pages`).
- В `svelte.config.js` — `paths.base` из `process.env.BASE_PATH` (для project-сайта: `/<имя-репозитория>`), локальная сборка: `BASE_PATH=/<repo> {{BUILD}} run build`.
- В настройках репозитория: Settings → Pages → Source: GitHub Actions.
{{/if}}
{{#if DEPLOY_VPS}}
### 9.3 Деплой на VPS

- Сервер: `{{VPS_USER}}@{{VPS_HOST}}`, порт `{{VPS_PORT}}`, каталог `{{VPS_PATH}}`, доступ: {{VPS_AUTH}}.
- Параметры подключения — только в `.env` (`VPS_HOST`, `VPS_USER`, `VPS_PORT`, `VPS_PATH`, `VPS_SSH_KEY_PATH` или `VPS_PASSWORD`), не в репозитории.
- Способ деплоя: {{DEPLOY}}. Проверка после деплоя: health-check по HTTP и запись результата в `.ai/STATE.md`.
{{/if}}
{{#if DEPLOY_HOSTED}}
### 9.3 Деплой на хостинг

- Платформа: {{DEPLOY}}. Конфиг деплоя (`vercel.json` / `netlify.toml`) — в репозиторий, секреты — в переменные платформы.
{{/if}}

GitHub PAT: <https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens>

---

## 10. Порядок выполнения

1. **Скелет.** `package.json`, Vite, SvelteKit, `jsconfig.json` с алиасом `$lib`, `adapter-static`, `.gitignore`, `.env`, `.env.example`.
2. **Генератор памяти.** `scripts/ai-sync.js` + скрипт `ai:sync`. Запустить на пустых слоях — должен отработать без падения.
3. **Протокол.** `CLAUDE.md`, `.ai/STATE.md` (пустой шаблон), `.ai/MAP.md` (сгенерирован).
4. **Токены стилей.** `src/app.css`: палитра, `--sp-*`, `--fs-*`, `--r-*`, `--dur-*`, тёмная/светлая темы.
5. **Слой `js`.** 3–5 чистых модулей, нужных домену: хранилище, форматирование, генерация id, доменные расчёты. Каждый — со схемой и barrel.
6. **Слой `state`.** 1–2 стора на рунах + персистентность через `js`-хранилище. Схемы описывают публичные методы.
7. **Слой `ui`.** 6–10 примитивов. Все имена с префиксом `Ui`. Ни один не знает о домене.
8. **Слой `features`.** 3–5 блоков, собранных из `ui` + `state`.
9. **Слой `widgets`.** 2–3 области экрана из `features`.
10. **Слой `pages` + `routes`.** Экраны и тонкие роуты.
11. **Документация.** `docs/` по списку из раздела 8.
12. **Проверка.** `{{BUILD}} run ai:sync && {{BUILD}} run check && {{BUILD}} run build`. Затем `git commit` + `git push`.
13. **Отчёт.** Что сделано, дерево слоёв с числом модулей, хеш коммита, что предлагаешь следующим.

---

## 11. Антипаттерны (за это задачу не принимаю)

- Папка `utils/`, `helpers/`, `common/`, `shared/` — свалка без ответственности. Каждая функция получает свой модуль.
- Импорт «вверх» или между соседями по слою, даже если «так короче».
- Модуль без схемы или без `index.js`.
- Схема, описывающая не то, что в коде.
- Стили компонента в глобальном CSS вместо `<style>` модуля.
- Магические числа вместо токенов.
- `STATE.md`, написанный «для отчёта», а не для следующей сессии.
- Один гигантский коммит «initial commit» со всем сразу.
- Токен в истории git. Если попал — переписать историю и перевыпустить токен, а не «забыть».

---

## 12. Ссылки

**Архитектура**

- Feature-Sliced Design: <https://feature-sliced.design/>
- FSD, документация в репозитории: <https://github.com/feature-sliced/documentation>
- Atomic Design (Brad Frost): <https://atomicdesign.bradfrost.com/>
- Bulletproof React: <https://github.com/alan2207/bulletproof-react>

**Память и протокол агента**

- AGENTS.md: <https://agents.md/>
- Claude Code, память и инструкции проекта: <https://docs.anthropic.com/en/docs/claude-code>
- Conventional Commits: <https://www.conventionalcommits.org/>
- Keep a Changelog: <https://keepachangelog.com/>

**Стек**

- SvelteKit: <https://svelte.dev/docs/kit>
- Svelte 5 runes: <https://svelte.dev/docs/svelte/what-are-runes>
- `adapter-static`: <https://svelte.dev/docs/kit/adapter-static>
- Vite: <https://vite.dev/guide/>

**Git и CI**

- Fine-grained PAT: <https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens>
- GitHub Actions: <https://docs.github.com/en/actions>

---

## 13. Формат ответа в чат

По завершении — только это, без пересказа рассуждений:

1. Дерево слоёв с количеством модулей в каждом.
2. Три-четыре строки: какое архитектурное решение принято и почему.
3. Хеш коммита и подтверждение пуша.
4. Фраза: «Контекст зафиксирован в `.ai/STATE.md`, можно открыть новый чат».

Если требуется решение человека (выбор из вариантов, доступы, спорное требование) — в конце ответа отдельной строкой напиши `STOP_HUMAN` и не пушь незавершённую задачу.

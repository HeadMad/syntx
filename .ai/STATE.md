# STATE

## Сделано (последний шаг)
- Браузерное расширение `apps/extension` (MV3, без сборки, общие токены темы с PWA):
  - `src/background.js` — движок: привязки, разбор команд, очередь задач, задержки, состояние агента, сериализация операций (serial), pump по таймеру и chrome.alarms.
  - `src/commands.js` — протокол команд: `parseCommands` (блоки ```syntx``` и `[[syntx:…]]`), `composeTaskText`, настройки агента по умолчанию.
  - `src/content.js` — content script: поле ввода/кнопка отправки (свои селекторы или автоопределение), MutationObserver по ответам, бейдж «Syntx · проект», игнор текста задач пользователя (нужен JSON-payload в блоке syntx).
  - `src/app/*` — интерфейс: список проектов, страница проекта, привязки к страницам (несколько на проект), пульт агента, журнал, темы.
  - Несколько привязок к страницам; у каждой — свои селекторы (input/send/message) и статус.
  - Цикл: Старт → задача → ответ модели → команды → следующая задача; `next/queue/wait/set/open/notify/stop`; авто-продолжение при отсутствии команд; лимит шагов; пауза/стоп.
- Протокол в `packages/protocol`: `configs/commands.config.json` + `compiler/buildCommands.js` (`buildCommandsBlock`, `buildTaskReminder`), блок команд добавлен в стартовый и системный общий промпты PWA.
- Проверено в Chromium (Playwright, расширение загружено): создание проекта, привязка двух страниц, бейдж, автоцикл 6 шагов, стоп/рестарт, парсер всех команд.

## Изменённые файлы
- packages/protocol/{configs/commands.config.json, compiler/buildCommands.js, compiler/buildPrompts.js, index.js}
- apps/extension/{manifest.json, package.json, README.md, icons/*, src/background.js, src/content.js, src/commands.js, src/app/{index.html,app.css,app.js}}
- PROJECT.md, .ai/STATE.md

## Следующий шаг
- Загрузить расширение в Chrome (chrome://extensions → «Загрузить распакованное» → apps/extension), привязать страницу чата Syntx, «Старт».
- При необходимости: селекторы конкретной вёрстки чата в карточке привязки; вкладка/панель управления на других страницах.

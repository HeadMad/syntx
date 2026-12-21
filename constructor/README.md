# Конструктор промпта (SvelteKit 5 + adapter-static)

Форма → готовый markdown-промпт для ИИ-агента. Деплоится на GitHub Pages: <https://headmad.github.io/syntx-workflow/>

## Запуск

```bash
npm install
npm run dev          # http://localhost:5173
npm run check        # svelte-check
npm run build        # статика в build/
```

Сборка под GitHub Pages (с префиксом пути):

```bash
BASE_PATH=/syntx-workflow npm run build
```

## Где что лежит

| Файл | Назначение |
|------|-----------|
| `src/lib/prompt-template.md` | мастер-шаблон промпта с плейсхолдерами `{{KEY}}` |
| `src/lib/fields.js` | описание полей (селекты и тексты), значения по умолчанию |
| `src/lib/render.js` | подстановка `{{KEY}}` → значения, поиск незаполненных |
| `src/routes/+page.svelte` | форма + превью + копирование/скачивание, `localStorage` |

## Как добавить переменную

1. Добавь `{{NEW_KEY}}` в `prompt-template.md`.
2. Опиши поле в `fields.js` (в `SELECTS` или `TEXTS`) с тем же `key: 'NEW_KEY'`.
3. Скопируй `prompt-template.md` в `../prompts/initial.md`.

Если плейсхолдер есть, а поля нет — конструктор покажет «Не заполнено: NEW_KEY».

# CLAUDE.md — протокол агента для репозитория syntx-workflow

Этот репозиторий — **инфраструктура рабочего процесса**, а не приложение:
`constructor/` (SvelteKit, конструктор промпта → GitHub Pages) и `template/` (шаблон проекта для будущих репозиториев).

## Что можно и нельзя менять

- `constructor/` — приложение: SvelteKit + Svelte 5 (runes) + adapter-static, `paths.base` из `process.env.BASE_PATH`.
- `template/` — шаблон проекта; правки в нём — это правки для **будущих** проектов.
- `constructor/src/lib/prompt-template.md` — мастер-шаблон промпта (`{{KEY}}`), совпадает с `prompts/initial.md`.
- Не ломай контракт: `{{KEY}}` должны совпадать с ключами из `constructor/src/lib/fields.js`.

## Команды

```bash
cd constructor
npm install
npm run dev                          # локально
npm run check                        # svelte-check
BASE_PATH=/syntx-workflow npm run build   # прод-сборка под GitHub Pages
```

## Завершение задачи

1. `cd constructor && npm run check && npm run build` — без ошибок.
2. Если менял шаблон промпта — синхронизируй `prompts/initial.md`.
3. Проверь `git status`: `.env` не в индексе.
4. `git commit` (Conventional Commits) + `git push`.
5. Отчёт: что изменилось, хеш коммита.

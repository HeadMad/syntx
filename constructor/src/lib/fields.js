/**
 * Описание полей конструктора: селекты (переменные-перечисления) и текстовые поля.
 * Ключи должны совпадать с плейсхолдерами {{KEY}} в prompt-template.md.
 */

export const SELECTS = [
	{
		key: 'STACK',
		label: 'Стек',
		hint: 'Runtime + SvelteKit + Svelte 5 (runes) + Vite',
		options: [
			'Bun + SvelteKit + Svelte 5 (runes) + Vite',
			'Node.js + SvelteKit + Svelte 5 (runes) + Vite',
			'Deno + SvelteKit + Svelte 5 (runes) + Vite'
		]
	},
	{
		key: 'BUILD',
		label: 'Сборка / пакетный менеджер',
		hint: 'Подставляется в команды: run build, run check, run ai:sync',
		options: ['pnpm', 'bun', 'npm']
	},
	{
		key: 'STORAGE',
		label: 'Хранение',
		hint: 'Где живут данные',
		options: [
			'IndexedDB (local-first) + SQLite на сервере',
			'SQLite (Drizzle ORM) на сервере',
			'PostgreSQL (Drizzle ORM)',
			'localStorage (local-first, без сервера)',
			'Supabase (Postgres + Auth)'
		]
	},
	{
		key: 'UI_LANG',
		label: 'Язык интерфейса',
		options: ['ru-RU', 'en-US']
	},
	{
		key: 'DEPLOY',
		label: 'Деплой',
		options: [
			'VPS (Docker + nginx)',
			'VPS (systemd + Node/Bun)',
			'GitHub Pages (static)',
			'Vercel',
			'Netlify'
		]
	},
	{
		key: 'VISIBILITY',
		label: 'Видимость репозитория',
		options: ['Приватный (private)', 'Публичный (public)']
	}
];

export const TEXTS = [
	{
		key: 'PROJECT_NAME',
		group: 'project',
		label: 'Название проекта',
		placeholder: 'Chats'
	},
	{
		key: 'PROJECT_IDEA',
		group: 'project',
		label: 'Идея / описание (2–4 предложения)',
		multiline: true,
		rows: 4,
		placeholder: 'Делаем сервис создания чатов и доступа к ним по ссылке…'
	},
	{
		key: 'PROJECT_TOPIC',
		group: 'project',
		label: 'Тема проекта одной строкой',
		placeholder: 'Сервис создания чатов с доступом и правами по ссылке'
	},
	{
		key: 'GITHUB_REPO',
		group: 'project',
		label: 'GitHub-репозиторий',
		placeholder: 'https://github.com/HeadMad/…'
	},
	{
		key: 'STYLE',
		group: 'details',
		label: 'Стиль / дизайн',
		placeholder: 'минимализм, светлая и тёмная тема, системный шрифт, скругления 8–12px'
	},
	{
		key: 'EXTRA',
		group: 'details',
		label: 'Доп. требования (необязательно)',
		multiline: true,
		rows: 3,
		placeholder: 'Например: без внешних UI-библиотек, только CSS-переменные; тесты на Vitest'
	}
];

export const DEFAULT_VALUES = {
	PROJECT_NAME: 'Новый проект',
	PROJECT_IDEA: 'Опиши идею в 2–4 предложениях: что это, для кого и какую задачу решает.',
	PROJECT_TOPIC: 'Тема проекта одной строкой',
	GITHUB_REPO: 'https://github.com/HeadMad/…',
	STYLE: 'минимализм, светлая и тёмная тема, системный шрифт, скругления 8–12px',
	EXTRA: '—'
};

/** Стартовые значения всех полей: дефолтные тексты + первые опции селектов. */
export function defaultValues() {
	const values = { ...DEFAULT_VALUES };
	for (const field of SELECTS) values[field.key] = field.options[0];
	return values;
}

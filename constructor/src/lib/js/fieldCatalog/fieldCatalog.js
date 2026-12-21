/** Каталог полей конструктора: селекты, текстовые поля, условия видимости и значения по умолчанию. */

export const GROUPS = [
	{ id: 'project', title: 'Проект' },
	{ id: 'variables', title: 'Переменные (селекты)' },
	{ id: 'github', title: 'Доступ к GitHub' },
	{ id: 'vps', title: 'Доступ к серверу (VPS)' },
	{ id: 'details', title: 'Детали' }
];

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
		hint: 'От выбора зависят поля доступа и права PAT',
		options: [
			'GitHub Pages (static)',
			'VPS (Docker + nginx)',
			'VPS (systemd + Node/Bun)',
			'Vercel',
			'Netlify'
		]
	},
	{
		key: 'VPS_AUTH',
		group: 'vps',
		label: 'Доступ к VPS',
		options: ['SSH-ключ', 'Пароль'],
		visibleIf: { key: 'DEPLOY', startsWith: 'VPS' }
	},
	{
		key: 'VISIBILITY',
		label: 'Видимость репозитория',
		options: ['Приватный (private)', 'Публичный (public)']
	},
	{
		key: 'GITHUB_ACCESS',
		label: 'Как агент получает токен',
		hint: 'От способа зависят права PAT',
		options: ['PAT в .env (локально)', 'PAT в Secrets GitHub Actions', 'Fine-grained PAT на сессию']
	}
];

const VPS_ONLY = { key: 'DEPLOY', startsWith: 'VPS' };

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
		key: 'GITHUB_LOGIN',
		group: 'github',
		label: 'Владелец репозитория (логин)',
		placeholder: 'HeadMad'
	},
	{
		key: 'GITHUB_TOKEN_VAR',
		group: 'github',
		label: 'Имя переменной с токеном',
		hint: 'Имя переменной окружения из .env, под которым лежит PAT',
		placeholder: 'GITHUB_TOKEN'
	},
	{
		key: 'VPS_HOST',
		group: 'vps',
		label: 'Хост или IP сервера',
		placeholder: '203.0.113.10',
		visibleIf: VPS_ONLY
	},
	{
		key: 'VPS_USER',
		group: 'vps',
		label: 'Пользователь SSH',
		placeholder: 'deploy',
		visibleIf: VPS_ONLY
	},
	{
		key: 'VPS_PORT',
		group: 'vps',
		label: 'Порт SSH',
		placeholder: '22',
		visibleIf: VPS_ONLY
	},
	{
		key: 'VPS_PATH',
		group: 'vps',
		label: 'Каталог приложения на сервере',
		placeholder: '/opt/app',
		visibleIf: VPS_ONLY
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
	GITHUB_LOGIN: 'HeadMad',
	GITHUB_TOKEN_VAR: 'GITHUB_TOKEN',
	VPS_HOST: '',
	VPS_USER: 'deploy',
	VPS_PORT: '22',
	VPS_PATH: '/opt/app',
	STYLE: 'минимализм, светлая и тёмная тема, системный шрифт, скругления 8–12px',
	EXTRA: '—'
};

/** Стартовые значения всех полей: дефолтные тексты + первые опции селектов (деплой — GitHub Pages). */
export function defaultValues() {
	const values = { ...DEFAULT_VALUES };
	for (const field of SELECTS) values[field.key] = field.options[0];
	return values;
}

/** Проверяет, видно ли поле при текущих значениях (по условию visibleIf). */
export function isFieldVisible(field, values) {
	const cond = field.visibleIf;
	if (!cond) return true;
	const current = String(values[cond.key] ?? '');
	if (cond.equals !== undefined) return current === cond.equals;
	if (cond.startsWith !== undefined) return current.startsWith(cond.startsWith);
	if (cond.includes !== undefined) return current.includes(cond.includes);
	return true;
}

/** Отфильтровывает поля, скрытые условиями visibleIf. */
export function visibleOf(list, values) {
	return list.filter((field) => isFieldVisible(field, values));
}

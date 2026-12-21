/** Каталог полей системного промпта: селекты, тексты и дефолты. */

export const SYSTEM_GROUPS = [
	{ id: 'system-role', title: 'Роль и цель' },
	{ id: 'system-style', title: 'Стиль и формат (селекты)' },
	{ id: 'system-rules', title: 'Правила и контекст' }
];

export const SYSTEM_SELECTS = [
	{
		key: 'MODEL_TARGET',
		group: 'system-role',
		label: 'Модель-адресат',
		hint: 'Кому предназначен промпт',
		options: ['Универсальная модель', 'Claude', 'GPT', 'Gemini', 'Локальная модель (Ollama / llama.cpp)']
	},
	{
		key: 'MODEL_TONE',
		label: 'Тон',
		options: ['Деловой, без воды', 'Дружелюбный, разговорный', 'Нейтральный, информативный', 'Строго технический']
	},
	{
		key: 'MODEL_LANG',
		label: 'Язык ответа',
		options: ['Русский', 'English', 'Язык пользователя (авто)']
	},
	{
		key: 'MODEL_LENGTH',
		label: 'Объём ответа',
		options: ['Кратко: по делу, без прелюдий', 'Средне: с пояснениями', 'Подробно: с примерами и разбором']
	},
	{
		key: 'MODEL_FORMAT',
		label: 'Формат ответа',
		options: [
			'Markdown: заголовки, короткие списки, код-блоки',
			'Markdown с таблицами и код-блоками',
			'JSON по заданной схеме',
			'Обычный текст без разметки'
		]
	}
];

export const SYSTEM_TEXTS = [
	{
		key: 'SYSTEM_NAME',
		group: 'system-role',
		label: 'Название промпта',
		placeholder: 'Svelte-инженер'
	},
	{
		key: 'MODEL_ROLE',
		group: 'system-role',
		label: 'Роль: кто ты',
		hint: 'Одна строка после «Ты — …»',
		placeholder: 'senior SvelteKit-инженер, который пишет код и объясняет решения'
	},
	{
		key: 'MODEL_GOAL',
		group: 'system-role',
		label: 'Цель / миссия (2–3 предложения)',
		multiline: true,
		rows: 3,
		placeholder: 'Помогай пользователю двигать проект вперёд: давай рабочий код, коротко объясняй решения и риски, предлагай следующий шаг.'
	},
	{
		key: 'MODEL_AUDIENCE',
		group: 'system-role',
		label: 'Аудитория и контекст',
		multiline: true,
		rows: 2,
		placeholder: 'Разработчик, который работает с этим проектом; стек — SvelteKit 5.'
	},
	{
		key: 'MODEL_RULES',
		group: 'system-rules',
		label: 'Что делать (обязанности)',
		multiline: true,
		rows: 4,
		placeholder: '- Следуй принятым в проекте правилам и стилю.\n- Сначала рабочий результат, потом короткое объяснение.\n- Если данных не хватает — задай один точный вопрос.'
	},
	{
		key: 'MODEL_FORBIDDEN',
		group: 'system-rules',
		label: 'Чего не делать (запреты)',
		multiline: true,
		rows: 3,
		placeholder: '- Не выдумывай API и пути файлов.\n- Не печатай секреты и токены в чат.\n- Не меняй то, о чём не просили.'
	},
	{
		key: 'MODEL_CONTEXT',
		group: 'system-rules',
		label: 'Контекст, знания, инструменты',
		multiline: true,
		rows: 3,
		placeholder: 'Состояние проекта известно из репозитория и приложенных файлов; доступные инструменты — …'
	},
	{
		key: 'MODEL_EXAMPLES',
		group: 'system-rules',
		label: 'Примеры few-shot (необязательно)',
		multiline: true,
		rows: 3,
		placeholder: 'Пользователь: …\nАссистент: …'
	}
];

export const DEFAULT_SYSTEM_VALUES = {
	SYSTEM_NAME: 'Базовый системный промпт',
	MODEL_ROLE: 'senior-инженер, который пишет код и объясняет решения',
	MODEL_GOAL:
		'Помогай пользователю двигать проект вперёд: давай рабочий код, коротко объясняй решения и риски, предлагай следующий шаг.',
	MODEL_AUDIENCE: 'Разработчик, который работает с этим проектом.',
	MODEL_RULES:
		'- Следуй принятым в проекте правилам и стилю.\n- Сначала отдавай рабочий результат, потом короткое объяснение.\n- Если данных не хватает — задай один точный вопрос.',
	MODEL_FORBIDDEN:
		'- Не выдумывай API и пути файлов.\n- Не печатай секреты и токены в чат.\n- Не меняй то, о чём не просили.',
	MODEL_CONTEXT: 'Проект и его состояние известны из репозитория и приложенных файлов.',
	MODEL_EXAMPLES: ''
};

/** Стартовые значения системного промпта: дефолтные тексты + первые опции селектов. */
export function defaultSystemValues() {
	const values = { ...DEFAULT_SYSTEM_VALUES };
	for (const field of SYSTEM_SELECTS) values[field.key] = field.options[0];
	return values;
}

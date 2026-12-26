/**
 * Протокол команд агента для расширения.
 * Ответ нейросети заканчивается блоком ```syntx ... ``` (или [[syntx:...]]),
 * внутри — JSON-объект или массив объектов: {cmd, ...}.
 */

export const COMMAND_MARKER = 'syntx';
export const MAX_LOG = 120;

const BLOCK_RE = /```(?:syntx|syntx-commands?)\s*([\s\S]*?)```/gi;
const INLINE_RE = /\[\[\s*syntx\s*:\s*([\s\S]*?)\]\]/gi;

/** Компактный словарь функций — вставляется в системные промпты. */
export const COMMAND_DICTIONARY =
	'syntx v1 — блок ```syntx``` в конце ответа: JSON-объект или массив. ' +
	'next{task,delay?,assign?,role?} — следующий шаг (assign — id модели-исполнителя, role — роль); ' +
	'queue{tasks[]} — несколько задач; wait{sec}; set{key,value} — состояние агента; ' +
	'open{url}; notify{text}; stop{reason} — завершить цикл.';

/** Вырезает тела всех блоков команд из текста ответа. */
export function extractCommandBlocks(text) {
	const source = String(text ?? '');
	const blocks = [];
	for (const match of source.matchAll(BLOCK_RE)) blocks.push(match[1].trim());
	for (const match of source.matchAll(INLINE_RE)) blocks.push(match[1].trim());
	return blocks.filter(Boolean);
}

/** Приводит команду к каноническому виду. */
export function normalizeCommand(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const cmd = String(raw.cmd ?? raw.command ?? '').trim().toLowerCase();
	if (!cmd) return null;
	const out = { ...raw, cmd };
	if (typeof out.delay === 'string') out.delay = Number(out.delay) || 0;
	if (typeof out.sec === 'string') out.sec = Number(out.sec) || 0;
	if (typeof out.task === 'string') out.task = out.task.trim();
	if (typeof out.assign === 'string') out.assign = out.assign.trim();
	if (typeof out.role === 'string') out.role = out.role.trim();
	if (Array.isArray(out.tasks)) out.tasks = out.tasks.map((item) => String(item ?? '').trim()).filter(Boolean);
	return out;
}

/** Разбирает ответ нейросети в список команд и список ошибок парсинга. */
export function parseCommands(text) {
	const commands = [];
	const errors = [];
	for (const block of extractCommandBlocks(text)) {
		let data = null;
		try {
			data = JSON.parse(block);
		} catch {
			data = null;
		}
		if (data === null) {
			for (const line of block.split(/\r?\n/)) {
				const trimmed = line.trim().replace(/,$/, '');
				if (!trimmed) continue;
				try {
					data = data ?? [];
					const one = JSON.parse(trimmed);
					if (Array.isArray(one)) data.push(...one);
					else data.push(one);
				} catch {
					errors.push(`Не разобрана строка: ${trimmed.slice(0, 80)}`);
				}
			}
		}
		const list = Array.isArray(data) ? data : data ? [data] : [];
		for (const item of list) {
			const cmd = normalizeCommand(item);
			if (cmd) commands.push(cmd);
			else errors.push('Пустая команда в блоке syntx');
		}
	}
	return { commands, errors };
}

/** Текст задачи, который уходит в чат: роль/модель + задача + состояние + напоминание. */
export function composeTaskText({ task, iteration = 1, state = {}, reminder = '', role = '', model = '', roleDirective = '' }) {
	const lines = [];
	if (model) lines.push(`Исполнитель: ${model}.`);
	if (role) lines.push(`Роль: ${role}${roleDirective ? ` — ${roleDirective}` : ''}.`);
	const body = [String(task ?? '').trim()];
	if (lines.length) body.unshift(lines.join(' '), '');
	const entries = Object.entries(state ?? {}).filter(([, value]) => String(value ?? '').trim());
	if (entries.length) {
		body.push('', `Состояние агента: ${entries.map(([key, value]) => `${key}=${value}`).join('; ')}.`);
	}
	if (iteration) body.push('', `Шаг агента: ${iteration}.`);
	if (reminder) body.push(reminder);
	return body.join('\n').trim();
}

/** Значение по умолчанию для поля «продолжение», если модель не прислала команд. */
export const DEFAULT_CONTINUATION =
	'Продолжай следующий шаг: сделай одно законченное изменение, проверь сборку, обнови .ai/STATE.md и опиши результат.';

/** Настройки агента по умолчанию. */
export const DEFAULT_AGENT = {
	autoContinue: true,
	minDelay: 15,
	maxIterations: 200,
	continuation: DEFAULT_CONTINUATION,
	systemPrompt: '',
	state: {}
};

/** Промпт оркестратора по умолчанию. */
export const DEFAULT_ORCHESTRATOR_PROMPT = [
	'Ты — оркестратор агента. Планируй работу и раздавай шаги исполнителям.',
	'В конце каждого ответа добавляй блок syntx с командами.',
	'В next указывай assign (id модели из списка) и role, если шаг должен выполнять другой исполнитель.',
	'Если вся работа завершена — stop.'
].join('\n');

/** Разбор состояния агента из текста key=value. */
export function parseState(text) {
	const result = {};
	for (const line of String(text ?? '').split(/\r?\n/)) {
		const index = line.indexOf('=');
		if (index <= 0) continue;
		const key = line.slice(0, index).trim();
		const value = line.slice(index + 1).trim();
		if (key) result[key] = value;
	}
	return result;
}

/** Обратное преобразование состояния в текст. */
export function formatState(state) {
	return Object.entries(state ?? {})
		.map(([key, value]) => `${key}=${value}`)
		.join('\n');
}

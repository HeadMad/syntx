/**
 * Протокол команд агента для расширения.
 * Ответ нейросети заканчивается блоком ```syntx ... ``` (или [[syntx:...]]),
 * внутри — JSON-объект или массив объектов: {cmd, ...}.
 */

export const COMMAND_MARKER = 'syntx';
export const MAX_LOG = 120;

const BLOCK_RE = /```(?:syntx|syntx-commands?)\s*([\s\S]*?)```/gi;
const INLINE_RE = /\[\[\s*syntx\s*:\s*([\s\S]*?)\]\]/gi;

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

/** Текст задачи, который уходит в чат: задача + контекст состояния + напоминание о блоке команд. */
export function composeTaskText({ task, iteration = 1, state = {}, reminder = '' }) {
	const lines = [String(task ?? '').trim()];
	const entries = Object.entries(state ?? {}).filter(([, value]) => String(value ?? '').trim());
	if (entries.length) {
		lines.push('', `Состояние агента: ${entries.map(([key, value]) => `${key}=${value}`).join('; ')}.`);
	}
	if (iteration) lines.push('', `Шаг агента: ${iteration}.`);
	if (reminder) lines.push(reminder);
	return lines.join('\n').trim();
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

/** Безопасный разбор JSON-строки состояния агента. */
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

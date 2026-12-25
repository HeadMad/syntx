import commandsConfig from '../configs/commands.config.json' with { type: 'json' };

/** Каталог команд агента из commands.config.json. */
export const AGENT_COMMANDS = commandsConfig.commands;

/** Маркер блока команд в ответе модели. */
export const COMMAND_MARKER = commandsConfig.marker;

/** Готовый блок «Команды расширения» для системных промптов. */
export function buildCommandsBlock() {
	return commandsConfig.block.join('\n');
}

/** Строка-напоминание, которая добавляется к автоматически отправляемой задаче. */
export function buildTaskReminder({ iteration = 1, state = {} } = {}) {
	const lines = [`Шаг агента: ${iteration}.`];
	const entries = Object.entries(state ?? {}).filter(([, value]) => String(value ?? '').trim());
	if (entries.length) {
		lines.push(`Состояние агента: ${entries.map(([key, value]) => `${key}=${value}`).join('; ')}.`);
	}
	lines.push(
		'В конце ответа добавь блок ```syntx``` с JSON-командой: `{"cmd":"next","task":"...","delay":15}` — или `{"cmd":"stop","reason":"..."}`, если работа завершена.'
	);
	return lines.join('\n');
}

/** Базовые системные промпты: presets.md → список { id, name, model, text }. */

import raw from './presets.md?raw';

export const NO_PRESET = '— без базового —';

export const SYSTEM_PRESETS = raw
	.split(/^=== /m)
	.map((chunk) => chunk.trim())
	.filter(Boolean)
	.map((chunk) => {
		const end = chunk.indexOf('\n');
		const head = (end < 0 ? chunk : chunk.slice(0, end)).split('|').map((part) => part.trim());
		return { id: head[0], name: head[1], model: head[2] ?? '', text: end < 0 ? '' : chunk.slice(end + 1).trim() };
	});

export const PRESET_NAMES = [NO_PRESET, ...SYSTEM_PRESETS.map((preset) => preset.name)];

/** Базовый промпт по названию (значению селекта). */
export function presetByName(name) {
	return SYSTEM_PRESETS.find((preset) => preset.name === name) ?? null;
}

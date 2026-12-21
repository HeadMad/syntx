/** Промпт проекта: фабрика, нормализация, лимит 4000 и сборка системного промпта с навыками. */

import { skillsSection } from '$lib/js/skills/index.js';
import { NO_PRESET } from '$lib/js/systemPresets/index.js';

export const SYSTEM_LIMIT = 4000;

export const PROMPT_KINDS = [
	{ id: 'start', label: 'Стартовый' },
	{ id: 'system', label: 'Системный' }
];

/** Базовые значения системного промпта. */
export function defaultSystemValues() {
	return { PRESET: NO_PRESET, TEXT: '' };
}

/** Новый id промпта. */
export function newPromptId() {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
	return `pr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Новый промпт: kind — 'start' или 'system'. */
export function newPrompt({ name = '', kind = 'start', values = {}, skillIds = [] } = {}) {
	const now = Date.now();
	return {
		id: newPromptId(),
		name: String(name).trim() || 'Промпт',
		kind: kind === 'system' ? 'system' : 'start',
		values: { ...values },
		skillIds: [...skillIds],
		createdAt: now,
		updatedAt: now
	};
}

/** Приводит произвольный объект к валидному промпту или null. */
export function normalizePrompt(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const values = {};
	for (const [key, value] of Object.entries(raw.values ?? {})) {
		values[key] = typeof value === 'string' ? value : String(value ?? '');
	}
	const now = Date.now();
	return {
		id: typeof raw.id === 'string' && raw.id ? raw.id : newPromptId(),
		name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Промпт',
		kind: raw.kind === 'system' ? 'system' : 'start',
		values,
		skillIds: Array.isArray(raw.skillIds) ? raw.skillIds.filter((id) => typeof id === 'string') : [],
		createdAt: Number(raw.createdAt) || now,
		updatedAt: Number(raw.updatedAt) || now
	};
}

/** Копия промпта с пометкой «(копия)». */
export function clonePrompt(prompt) {
	return newPrompt({
		name: `${prompt.name} (копия)`,
		kind: prompt.kind,
		values: prompt.values,
		skillIds: prompt.skillIds
	});
}

/** Сколько символов остаётся на текст при выбранных навыках. */
export function maxTextChars(skillList) {
	return Math.max(0, SYSTEM_LIMIT - skillsSection(skillList).length);
}

/** Итоговый системный промпт: текст + раздел «## Навыки», с подсчётом лимита. */
export function composeSystemPrompt(prompt, skillList) {
	const body = String(prompt?.values?.TEXT ?? '').trimEnd();
	const section = skillsSection(skillList);
	const composed = body + section;
	return {
		body,
		section,
		composed,
		total: composed.length,
		limit: SYSTEM_LIMIT,
		over: composed.length > SYSTEM_LIMIT
	};
}

/** Урезает текст под лимит с учётом навыков. */
export function fitText(text, skillList) {
	const raw = String(text ?? '');
	const max = maxTextChars(skillList);
	if (raw.length <= max) return raw;
	if (max <= 0) return '';
	return `${raw.slice(0, max - 1).trimEnd()}…`;
}

/** Текст системного промпта из полей старой версии (для миграции). */
export function legacySystemText(values) {
	const parts = [];
	if (values.MODEL_ROLE) parts.push(`Ты — ${values.MODEL_ROLE}.`);
	if (values.MODEL_GOAL) parts.push(`## Цель\n\n${values.MODEL_GOAL}`);
	if (values.MODEL_AUDIENCE) parts.push(`## Аудитория и контекст\n\n${values.MODEL_AUDIENCE}`);
	if (values.MODEL_RULES) parts.push(`## Что делать\n\n${values.MODEL_RULES}`);
	if (values.MODEL_FORBIDDEN) parts.push(`## Чего не делать\n\n${values.MODEL_FORBIDDEN}`);
	if (values.MODEL_CONTEXT) parts.push(`## Контекст и инструменты\n\n${values.MODEL_CONTEXT}`);
	if (values.MODEL_EXAMPLES) parts.push(`## Примеры\n\n${values.MODEL_EXAMPLES}`);
	return parts.join('\n\n');
}

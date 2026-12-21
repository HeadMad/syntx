/** Проект: имя и список промптов; фабрика, клонирование, нормализация. */

import { normalizePrompt, newPromptId } from '$lib/js/promptModel/index.js';

/** Новый id проекта. */
export function newProjectId() {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
	return `prj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Новый проект с пустым списком промптов. */
export function newProject({ name = '' } = {}) {
	const now = Date.now();
	return { id: newProjectId(), name: String(name).trim() || 'Новый проект', prompts: [], createdAt: now, updatedAt: now };
}

/** Копия проекта с новыми id промптов. */
export function cloneProject(project) {
	const now = Date.now();
	const copy = JSON.parse(JSON.stringify(project));
	copy.id = newProjectId();
	copy.name = `${project.name} (копия)`;
	copy.prompts = (copy.prompts ?? []).map((prompt) => ({ ...prompt, id: newPromptId() }));
	copy.createdAt = now;
	copy.updatedAt = now;
	return copy;
}

/** Приводит произвольный объект к валидному проекту или null. */
export function normalizeProject(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const now = Date.now();
	return {
		id: typeof raw.id === 'string' && raw.id ? raw.id : newProjectId(),
		name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : 'Новый проект',
		prompts: Array.isArray(raw.prompts) ? raw.prompts.map(normalizePrompt).filter(Boolean) : [],
		createdAt: Number(raw.createdAt) || now,
		updatedAt: Number(raw.updatedAt) || now
	};
}

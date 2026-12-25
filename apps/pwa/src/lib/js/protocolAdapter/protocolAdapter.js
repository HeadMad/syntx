/**
 * Единственная точка входа в packages/protocol для PWA:
 * конфиги, разрешение id → объекты, видимость полей и сборка промптов.
 */
import archetypesConfig from '@syntx/protocol/configs/archetypes.config.json';
import modelsConfig from '@syntx/protocol/configs/models.config.json';
import skillsConfig from '@syntx/protocol/configs/skills.config.json';
import rulesConfig from '@syntx/protocol/configs/rules.config.json';
import formsConfig from '@syntx/protocol/configs/forms.schema.json';
import {
	SYSTEM_LIMIT,
	SYSTEM_WARN,
	SCENARIOS,
	charCount,
	limitStatus,
	shrinkHint,
	buildStartPrompt,
	buildSystemCommon,
	buildSystemModel,
	buildReauthSnippet
} from '@syntx/protocol';

export const ARCHETYPES = archetypesConfig.archetypes;
export const MODELS = modelsConfig.models;
export const BASE_ROLES = modelsConfig.roles;
export const SKILLS = skillsConfig.skills;
export const RULES = rulesConfig.packages;
export const FORM_SECTIONS = formsConfig.sections;
export const LIMIT = SYSTEM_LIMIT;
export const WARN_AT = SYSTEM_WARN;
export const SCENARIO_LIST = SCENARIOS;

/** Заголовки шагов мастера проекта. */
export const WIZARD_STEPS = [
	'Формат репозитория',
	'Название и привязка репозитория',
	'Тип проекта и технологии',
	'Архитектура',
	'Вторая память и файлы агента'
];

/** Мапа иконок Material Symbols для архетипов. */
export const ARCHETYPE_ICONS = {
	'web-pwa': 'globe',
	'mobile-capacitor': 'smartphone',
	'tma': 'send',
	'tg-bot': 'smart_toy',
	'backend-api': 'dns',
	'lib-cli': 'inventory_2',
	'custom': 'code'
};

/** Архетип по id. */
export function archetypeById(id) {
	return ARCHETYPES.find((item) => item.id === id) ?? null;
}

/** Иконка архетипа. */
export function archetypeIcon(id) {
	return ARCHETYPE_ICONS[id] ?? 'folder';
}

/** Список ИИ (производителей), у которых есть модели. */
export const VENDORS = [...new Set(MODELS.map((item) => item.vendor))];

/** Модели конкретного ИИ. */
export function modelsByVendor(vendor) {
	return MODELS.filter((item) => item.vendor === vendor);
}

/** Модель по id. */
export function modelById(id) {
	return MODELS.find((item) => item.id === id) ?? null;
}

/** Базовые роли + пользовательские. */
export function allRoles(customRoles = []) {
	return [...BASE_ROLES, ...(customRoles ?? [])];
}

/** Роль по id (с учётом пользовательских). */
export function roleById(id, customRoles = []) {
	return allRoles(customRoles).find((item) => item.id === id) ?? null;
}

/** Библиотека навыков + пользовательские. */
export function allSkills(customSkills = []) {
	return [...SKILLS, ...(customSkills ?? [])];
}

/** Навыки по списку id. */
export function skillsByIds(ids = [], customSkills = []) {
	const pool = allSkills(customSkills);
	return ids.map((id) => pool.find((item) => item.id === id)).filter(Boolean);
}

/** Пакеты правил по id: core всегда первый, остальные — в порядке выбора. */
export function rulesByIds(ids = [], atomicArch = true) {
	if (!atomicArch) return [];
	const selected = RULES.filter((pack) => pack.always || ids.includes(pack.id));
	return selected.sort((a, b) => Number(Boolean(b.always)) - Number(Boolean(a.always)));
}

/** Видно ли поле при текущих значениях (visibleIf: equals). */
export function isFieldVisible(field, values = {}) {
	const cond = field?.visibleIf;
	if (!cond) return true;
	if (cond.equals !== undefined) return values[cond.key] === cond.equals;
	if (cond.truthy) return Boolean(values[cond.key]);
	return true;
}

/** Секции формы для режима simple|pro с учётом visibleIf. */
export function visibleSections(mode = 'simple', values = {}) {
	return FORM_SECTIONS.map((section) => ({
		id: section.id,
		title: section.title,
		fields: section.fields.filter(
			(field) => (field.modes ?? ['simple', 'pro']).includes(mode) && isFieldVisible(field, values)
		)
	})).filter((section) => section.fields.length);
}

/** Значения формы по умолчанию из forms.schema.json. */
export function formDefaults() {
	const values = {};
	for (const section of FORM_SECTIONS) {
		for (const field of section.fields) {
			if (field.default !== undefined) values[field.key] = field.default;
			else if (field.type === 'toggle') values[field.key] = false;
			else if (field.type === 'multiselect') values[field.key] = [];
			else values[field.key] = '';
		}
	}
	return values;
}

/** Новый модуль монорепозитория по архетипу. */
export function newModule(archetypeId = 'web-pwa', path = '', id = '') {
	const archetype = archetypeById(archetypeId);
	return {
		id: id || `mod-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
		path,
		archetypeId,
		stack: archetype ? [...archetype.stack] : [],
		lang: archetype?.lang ?? 'JS',
		customTech: '',
		customTechs: []
	};
}

/** Сбрасывает стек модуля на дефолтный для архетипа, сохраняя state, если он уже кастомизировался. */
export function resetStack(module, archetypeId) {
	const archetype = archetypeById(archetypeId);
	return {
		...module,
		archetypeId,
		stack: archetype ? [...archetype.stack] : [],
		lang: archetype?.lang ?? module.lang ?? 'JS',
		customTechs: Array.isArray(module.customTechs) ? [...module.customTechs] : []
	};
}

/** Черновик проекта для мастера. */
export function defaultDraft() {
	return {
		name: '',
		description: '',
		format: 'single',
		rootName: 'syntx-toolkit',
		modules: [newModule('web-pwa')],
		...formDefaults(),
		scenario: SCENARIOS[0].id,
		task: '',
		entry: '',
		startSkills: ['ponytail'],
		startRules: ['styles', 'state', 'js'],
		modelId: MODELS[0].id,
		roleId: BASE_ROLES[0].id,
		modelSkills: ['ponytail']
	};
}

/** Промпт «Стартовый». */
export function composeStart(project, customSkills = []) {
	return buildStartPrompt({
		project,
		scenario: project.prompts?.scenario,
		task: project.prompts?.task,
		entry: project.prompts?.entry,
		skills: skillsByIds(project.prompts?.startSkills ?? [], customSkills),
		rules: rulesByIds(project.prompts?.startRules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

/** Промпт «Системный (общий)». */
export function composeCommon(project, customSkills = []) {
	return buildSystemCommon({
		project,
		skills: skillsByIds(project.prompts?.commonSkills ?? [], customSkills),
		rules: rulesByIds(project.rules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

/** Промпт «Системный (для модели)». */
export function composeModel(project, customRoles = [], customSkills = []) {
	return buildSystemModel({
		project,
		model: modelById(project.prompts?.modelId),
		role: roleById(project.prompts?.roleId, customRoles),
		skills: skillsByIds(project.prompts?.modelSkills ?? [], customSkills),
		rules: rulesByIds(project.rules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

/** Свой промпт: база по типу + свободный текст снизу. */
export function composeCustom(project, item, customRoles = [], customSkills = []) {
	const kind = item?.kind ?? 'start';
	const skills = skillsByIds(item?.skills ?? [], customSkills);
	let base = '';
	if (kind === 'model') {
		base = buildSystemModel({
			project,
			model: modelById(item?.modelId ?? project.prompts?.modelId),
			role: roleById(item?.roleId ?? project.prompts?.roleId, customRoles),
			skills,
			rules: rulesByIds(project.rules ?? [], project.atomicArch),
			archetypes: ARCHETYPES
		});
	} else if (kind === 'common') {
		base = buildSystemCommon({
			project,
			skills,
			rules: rulesByIds(project.rules ?? [], project.atomicArch),
			archetypes: ARCHETYPES
		});
	} else {
		base = buildStartPrompt({
			project,
			scenario: project.prompts?.scenario,
			task: project.prompts?.task,
			entry: project.prompts?.entry,
			skills,
			rules: rulesByIds(project.prompts?.startRules ?? [], project.atomicArch),
			archetypes: ARCHETYPES
		});
	}
	const extra = String(item?.text ?? '').trim();
	return extra ? `${base}\n\n${extra}` : base;
}

/** Сниппет Re-auth для песочницы. */
export function composeReauth(project) {
	const github = project?.github ?? {};
	return buildReauthSnippet({
		repoUrl: github.repoUrl,
		branch: github.branch,
		pat: github.pat,
		tokenPath: github.tokenPath,
		statePath: project?.memory ? '.ai/STATE.md' : ''
	});
}

/** Счётчик и подсказка по лимиту 4000. */
export function limitInfo(text) {
	const count = charCount(text);
	const status = limitStatus(count);
	return { count, limit: LIMIT, warnAt: WARN_AT, status, hint: shrinkHint(count) };
}

/** Плашка-подсказка по Syntx AI для стартового промпта. */
export function syntxHint(modelId) {
	const model = modelById(modelId) ?? MODELS[0];
	const toggles = model.toggles ?? {};
	const lines = [`1. Выбери модель: ${model.name}.`];
	if (toggles.thinking) lines.push('2. Включи галочку: Размышления (Deep Research — выкл).');
	else if (toggles.planning) lines.push('2. Включи галочку: Планирование (Deep Research — выкл).');
	else lines.push('2. Доп. тумблеры не нужны (Deep Research — выкл).');
	lines.push('3. Вставь текст в чат.');
	return lines.join(' ');
}

/** Сводка проекта одной строкой (для списков). */
export function projectSummary(project) {
	const archetype = archetypeById(project.modules?.[0]?.archetypeId);
	const format = project.format === 'mono' ? `моно · ${project.modules?.length ?? 0} мод.` : 'одиночный';
	return `${format}${archetype ? ` · ${archetype.title}` : ''}`;
}

/**
 * Мост расширения к packages/protocol (аналог protocolAdapter в PWA).
 * Сам протокол — в `../protocol.js` (генерируется `scripts/build-extension-protocol.js`).
 * Здесь только разбор id → объекты и сборка трёх промптов + Re-auth.
 */
import {
	ARCHETYPES_CONFIG,
	MODELS_CONFIG,
	SKILLS_CONFIG,
	RULES_CONFIG,
	FORMS_CONFIG,
	SCENARIOS,
	SYSTEM_LIMIT,
	SYSTEM_WARN,
	buildStartPrompt,
	buildSystemCommon,
	buildSystemModel,
	buildReauthSnippet,
	charCount,
	limitStatus,
	shrinkHint
} from '../protocol.js';

export const ARCHETYPES = ARCHETYPES_CONFIG.archetypes;
export const MODELS = MODELS_CONFIG.models;
export const BASE_ROLES = MODELS_CONFIG.roles;
export const SKILLS = SKILLS_CONFIG.skills;
export const RULES = RULES_CONFIG.packages;
export const FORM_SECTIONS = FORMS_CONFIG.sections;
export const SCENARIO_LIST = SCENARIOS;
export const LIMIT = SYSTEM_LIMIT;
export const WARN_AT = SYSTEM_WARN;

/** Иконки Material Symbols для архетипов (оформление, не данные). */
export const ARCHETYPE_ICONS = {
	'web-pwa': 'public',
	'mobile-capacitor': 'smartphone',
	tma: 'send',
	'tg-bot': 'smart_toy',
	'backend-api': 'dns',
	'lib-cli': 'inventory_2',
	custom: 'code'
};

export function archetypeById(id) {
	return ARCHETYPES.find((item) => item.id === id) ?? null;
}

export function archetypeIcon(id) {
	return ARCHETYPE_ICONS[id] ?? 'folder';
}

export function modelById(id) {
	return MODELS.find((item) => item.id === id) ?? null;
}

export function roleById(id) {
	return BASE_ROLES.find((item) => item.id === id) ?? null;
}

export function skillsByIds(ids = []) {
	return ids.map((id) => SKILLS.find((item) => item.id === id)).filter(Boolean);
}

/** core всегда первый, остальные — в порядке выбора. */
export function rulesByIds(ids = [], atomicArch = true) {
	if (!atomicArch) return [];
	const selected = RULES.filter((pack) => pack.always || ids.includes(pack.id));
	return selected.sort((a, b) => Number(Boolean(b.always)) - Number(Boolean(a.always)));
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

let moduleSeq = 0;

/** Новый модуль монорепозитория по архетипу. */
export function newModule(archetypeId = 'web-pwa', path = '') {
	const archetype = archetypeById(archetypeId);
	moduleSeq += 1;
	return {
		id: `mod-${Date.now().toString(36)}-${moduleSeq}`,
		path,
		archetypeId,
		stack: archetype ? [...archetype.stack] : [],
		lang: archetype?.lang ?? 'JS',
		customTech: '',
		customTechs: []
	};
}

/** Черновик проекта для мастера. */
export function defaultDraft() {
	const defaults = formDefaults();
	return {
		name: '',
		description: '',
		format: 'single',
		rootName: 'syntx-toolkit',
		modules: [newModule('web-pwa')],
		atomicArch: defaults.atomicArch ?? true,
		rules: defaults.rules ?? [],
		memory: defaults.memory ?? true,
		github: { enabled: defaults.github ?? true, repoUrl: '', branch: 'main', tokenPath: '/tmp/.gh_token', pat: '' },
		scenario: SCENARIOS[0].id,
		task: '',
		entry: '',
		startSkills: ['ponytail'],
		startRules: ['styles', 'state', 'js'],
		modelId: MODELS[0]?.id ?? '',
		roleId: BASE_ROLES[0]?.id ?? '',
		commonSkills: [],
		modelSkills: ['ponytail']
	};
}

export function composeStart(project) {
	return buildStartPrompt({
		project,
		scenario: project.prompts?.scenario,
		task: project.prompts?.task,
		entry: project.prompts?.entry,
		skills: skillsByIds(project.prompts?.startSkills ?? []),
		rules: rulesByIds(project.prompts?.startRules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

export function composeCommon(project) {
	return buildSystemCommon({
		project,
		skills: skillsByIds(project.prompts?.commonSkills ?? []),
		rules: rulesByIds(project.rules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

export function composeModel(project) {
	return buildSystemModel({
		project,
		model: modelById(project.prompts?.modelId),
		role: roleById(project.prompts?.roleId),
		skills: skillsByIds(project.prompts?.modelSkills ?? []),
		rules: rulesByIds(project.rules ?? [], project.atomicArch),
		archetypes: ARCHETYPES
	});
}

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
	return { count, limit: LIMIT, warnAt: WARN_AT, status: limitStatus(count), hint: shrinkHint(count) };
}

/** Готовые программные промпты проекта: стартовый, общий, для модели, Re-auth. */
export function projectPrompts(project) {
	return {
		start: composeStart(project),
		common: composeCommon(project),
		model: composeModel(project),
		reauth: githubEnabled(project) ? composeReauth(project) : ''
	};
}

function githubEnabled(project) {
	return Boolean(project?.github?.enabled);
}

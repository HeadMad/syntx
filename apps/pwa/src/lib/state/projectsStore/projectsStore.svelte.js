import { base } from '$app/paths';
import { newId } from '$lib/js/idGen/index.js';
import { readJson, writeJson } from '$lib/js/storage/index.js';
import { buildShareUrl, readHashConfig } from '$lib/js/shareConfig/index.js';
import { defaultDraft, formDefaults, newModule } from '$lib/js/protocolAdapter/index.js';

const STORE_KEY = 'syntx-toolkit.projects.v1';
const UI_KEY = 'syntx-toolkit.ui.v1';

/** Приводит произвольный объект к проекту или null. */
function normalizeProject(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const defaults = formDefaults();
	const now = Date.now();
	const modules = Array.isArray(raw.modules) && raw.modules.length
		? raw.modules.map((module) => ({
				id: module.id || newId('mod'),
				path: module.path ?? '',
				archetypeId: module.archetypeId ?? 'web-pwa',
				stack: Array.isArray(module.stack) ? module.stack : [],
				lang: module.lang ?? 'JS',
				customTech: module.customTech ?? '',
				customTechs: Array.isArray(module.customTechs) ? module.customTechs : []
			}))
		: [newModule('web-pwa')];
	return {
		id: typeof raw.id === 'string' && raw.id ? raw.id : newId('prj'),
		name: String(raw.name ?? '').trim() || 'Новый проект',
		description: String(raw.description ?? '').trim(),
		createdAt: Number(raw.createdAt) || now,
		updatedAt: Number(raw.updatedAt) || now,
		format: raw.format === 'mono' ? 'mono' : 'single',
		rootName: raw.rootName ?? 'syntx-toolkit',
		modules,
		atomicArch: raw.atomicArch ?? defaults.atomicArch ?? true,
		rules: Array.isArray(raw.rules) ? raw.rules : defaults.rules ?? [],
		memory: raw.memory ?? defaults.memory ?? true,
		github: {
			enabled: raw.github?.enabled ?? raw.github ?? true,
			repoUrl: raw.github?.repoUrl ?? raw.repoUrl ?? '',
			branch: raw.github?.branch ?? raw.branch ?? 'main',
			tokenPath: raw.github?.tokenPath ?? raw.tokenPath ?? '/tmp/.gh_token',
			pat: raw.github?.pat ?? raw.pat ?? ''
		},
		prompts: {
			scenario: raw.prompts?.scenario ?? 'deploy',
			task: raw.prompts?.task ?? '',
			entry: raw.prompts?.entry ?? '',
			startSkills: Array.isArray(raw.prompts?.startSkills) ? raw.prompts.startSkills : ['ponytail'],
			startRules: Array.isArray(raw.prompts?.startRules) ? raw.prompts.startRules : ['styles', 'state', 'js'],
			commonSkills: Array.isArray(raw.prompts?.commonSkills) ? raw.prompts.commonSkills : [],
			modelId: raw.prompts?.modelId ?? 'claude-haiku-5.5',
			roleId: raw.prompts?.roleId ?? 'coder',
			modelSkills: Array.isArray(raw.prompts?.modelSkills) ? raw.prompts.modelSkills : ['ponytail'],
			custom: Array.isArray(raw.prompts?.custom)
				? raw.prompts.custom
						.filter((item) => item && typeof item.id === 'string' && item.id)
						.map((item) => ({
							id: item.id,
							title: String(item.title ?? '').trim() || 'Свой промпт',
							kind: ['start', 'common', 'model'].includes(item.kind) ? item.kind : 'start',
							vendor: String(item.vendor ?? ''),
							modelId: String(item.modelId ?? ''),
							roleId: String(item.roleId ?? ''),
							skills: Array.isArray(item.skills) ? item.skills : [],
							text: String(item.text ?? '')
						}))
				: []
		}
	};
}

/** Стор проектов: CRUD, режим Простой/Профи, localStorage и импорт из #cfg=. */
class ProjectsStore {
	projects = $state([]);
	activeId = $state(null);
	mode = $state('pro');
	ready = $state(false);
	notice = $state('');
	openRequested = $state(false);
	#noticeTimer = null;

	active = $derived(this.projects.find((item) => item.id === this.activeId) ?? null);
	sorted = $derived([...this.projects].sort((a, b) => b.updatedAt - a.updatedAt));

	/** Загружает проекты, режим и конфиг из URL-хэша. */
	init() {
		if (this.ready) return;
		const saved = readJson(STORE_KEY, []);
		if (Array.isArray(saved)) this.projects = saved.map(normalizeProject).filter(Boolean);
		const ui = readJson(UI_KEY, null);
		this.mode = 'pro';
		if (ui?.activeId && this.projects.some((item) => item.id === ui.activeId)) this.activeId = ui.activeId;
		this.#importHash();
		this.ready = true;
	}

	/** Переключает режим Простой / Профи. */
	setMode(mode) {
		this.mode = 'pro';
		writeJson(UI_KEY, { mode: this.mode, activeId: this.activeId });
	}

	/** Делает проект активным. */
	select(id) {
		if (!this.projects.some((item) => item.id === id)) return;
		this.activeId = id;
		writeJson(UI_KEY, { mode: this.mode, activeId: id });
	}

	/** Снимает флаг «открыть после импорта из ссылки». */
	consumeOpen() {
		this.openRequested = false;
	}

	/** Создаёт проект из черновика мастера и делает его активным. */
	create(draft) {
		const now = Date.now();
		const project = normalizeProject({
			id: newId('prj'),
			name: draft.name,
			description: draft.description ?? '',
			createdAt: now,
			updatedAt: now,
			format: draft.format,
			rootName: draft.format === 'mono' ? draft.name : draft.rootName,
			modules: draft.modules,
			atomicArch: draft.atomicArch,
			rules: draft.rules,
			memory: draft.memory,
			github: {
				enabled: draft.github,
				repoUrl: draft.repoUrl,
				branch: draft.branch,
				tokenPath: draft.tokenPath,
				pat: draft.pat
			},
			prompts: {
				scenario: draft.scenario,
				task: draft.task,
				entry: draft.entry,
				startSkills: draft.startSkills,
				startRules: draft.startRules,
				modelId: draft.modelId,
				roleId: draft.roleId,
				modelSkills: draft.modelSkills
			}
		});
		this.projects = [project, ...this.projects];
		this.activeId = project.id;
		this.#save();
		writeJson(UI_KEY, { mode: this.mode, activeId: project.id });
		this.flash('Проект создан');
		return project;
	}

	/** Обновляет проект из черновика мастера (редактирование). */
	update(id, draft) {
		const existing = this.projects.find((item) => item.id === id);
		if (!existing) return null;
		const current = $state.snapshot(existing);
		const updated = normalizeProject({
			...current,
			name: draft.name,
			description: draft.description ?? '',
			format: draft.format,
			rootName: draft.format === 'mono' ? draft.name : draft.rootName,
			modules: $state.snapshot(draft.modules),
			atomicArch: draft.atomicArch,
			rules: [...(draft.rules ?? [])],
			memory: draft.memory,
			github: {
				enabled: draft.github,
				repoUrl: draft.repoUrl,
				branch: draft.branch,
				tokenPath: draft.tokenPath,
				pat: draft.pat
			},
			prompts: {
				...current.prompts,
				scenario: draft.scenario,
				task: draft.task,
				entry: draft.entry,
				startSkills: draft.startSkills,
				startRules: draft.startRules,
				modelId: draft.modelId,
				roleId: draft.roleId,
				modelSkills: draft.modelSkills
			}
		});
		this.#mutate(id, () => updated);
		this.flash('Проект обновлён');
		return this.projects.find((item) => item.id === id) ?? null;
	}

	/** Обновляет верхние поля проекта. */
	patchProject(id, patch) {
		this.#mutate(id, (project) => ({ ...project, ...patch }));
	}

	/** Обновляет настройки GitHub. */
	patchGithub(id, patch) {
		this.#mutate(id, (project) => ({ ...project, github: { ...project.github, ...patch } }));
	}

	/** Обновляет поля промптов проекта. */
	patchPrompts(id, patch) {
		this.#mutate(id, (project) => ({ ...project, prompts: { ...project.prompts, ...patch } }));
	}

	/** Дублирует проект с новым id. */
	duplicate(id) {
		const source = this.projects.find((item) => item.id === id);
		if (!source) return null;
		const copy = normalizeProject($state.snapshot(source));
		copy.id = newId('prj');
		copy.name = `${source.name} (копия)`;
		copy.createdAt = Date.now();
		copy.updatedAt = Date.now();
		this.projects = [copy, ...this.projects];
		this.#save();
		this.flash('Копия проекта создана');
		return copy;
	}

	/** Удаляет проект. */
	remove(id) {
		const project = this.projects.find((item) => item.id === id);
		if (!project) return;
		this.projects = this.projects.filter((item) => item.id !== id);
		if (this.activeId === id) this.activeId = null;
		this.#save();
		writeJson(UI_KEY, { mode: this.mode, activeId: this.activeId });
		this.flash(`Проект «${project.name}» удалён`);
	}

	/** Копия конфигурации для ссылки: PAT вырезается, если не разрешён. */
	exportConfig(id, includePat = false) {
		const project = this.projects.find((item) => item.id === id);
		if (!project) return null;
		const config = $state.snapshot(project);
		if (!includePat && config.github) config.github.pat = '';
		return config;
	}

	/** Ссылка-шаринг: origin + base + #cfg=... */
	shareLink(id, includePat = false) {
		const config = this.exportConfig(id, includePat);
		if (!config) return '';
		const origin = typeof location !== 'undefined' ? location.origin : '';
		return buildShareUrl(`${origin}${base}/`, config);
	}

	/** Скачивает JSON-конфиг проекта файлом. */
	exportFile(id, includePat = false) {
		const config = this.exportConfig(id, includePat);
		if (!config || typeof document === 'undefined') return false;
		const slug = String(config.name || 'project')
			.toLowerCase()
			.replace(/[^a-z0-9а-яё]+/gi, '-')
			.replace(/^-+|-+$/g, '') || 'project';
		const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `${slug}.syntx.json`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
		this.flash('JSON-конфиг проекта скачан');
		return true;
	}

	/** Импортирует проект из JSON-конфига (объект). */
	importJson(raw) {
		const source = raw && typeof raw === 'object' && raw.project ? raw.project : raw;
		const project = normalizeProject(source);
		if (!project) return null;
		if (this.projects.some((item) => item.id === project.id)) project.id = newId('prj');
		project.updatedAt = Date.now();
		this.projects = [project, ...this.projects];
		this.activeId = project.id;
		this.#save();
		writeJson(UI_KEY, { mode: this.mode, activeId: project.id });
		this.flash(`Проект «${project.name}» загружен`);
		return project;
	}

	/** Короткое уведомление. */
	flash(message) {
		this.notice = message;
		clearTimeout(this.#noticeTimer);
		this.#noticeTimer = setTimeout(() => (this.notice = ''), 2600);
	}

	#mutate(id, updater) {
		const index = this.projects.findIndex((item) => item.id === id);
		if (index < 0) return;
		const next = { ...updater(this.projects[index]), updatedAt: Date.now() };
		this.projects = this.projects.map((item, i) => (i === index ? next : item));
		this.#save();
	}

	#save() {
		writeJson(STORE_KEY, $state.snapshot(this.projects));
	}

	#importHash() {
		if (typeof location === 'undefined') return;
		const raw = readHashConfig(location.hash);
		if (!raw) return;
		const project = normalizeProject(raw);
		if (!project) return;
		const existing = this.projects.find((item) => item.id === project.id);
		if (existing) {
			this.activeId = existing.id;
		} else {
			this.projects = [project, ...this.projects];
			this.activeId = project.id;
		}
		this.openRequested = true;
		this.#save();
		history.replaceState(null, '', location.pathname + location.search);
	}
}

export const projectsStore = new ProjectsStore();
export default projectsStore;

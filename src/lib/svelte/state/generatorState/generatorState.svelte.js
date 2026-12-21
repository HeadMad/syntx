import { START_GROUPS, START_SELECTS, START_TEXTS, defaultStartValues } from '$lib/js/startFields/index.js';
import { visibleOf } from '$lib/js/fieldVisibility/index.js';
import { renderPrompt, unfilledKeys } from '$lib/js/renderPrompt/index.js';
import { startTemplate } from '$lib/js/templates/index.js';
import { patScopes, patSummary, patShort } from '$lib/js/patScopes/index.js';
import { slugify } from '$lib/js/slugify/index.js';
import { openDb, dbGet, dbGetAll, dbPut, dbDelete } from '$lib/js/idb/index.js';
import { SKILLS, SKILL_CATEGORIES, skillsBlock, normalizeCustomSkill } from '$lib/js/skills/index.js';
import { PRESET_NAMES, presetByName } from '$lib/js/systemPresets/index.js';
import {
	SYSTEM_LIMIT,
	PROMPT_KINDS,
	defaultSystemValues,
	newPrompt,
	newPromptId,
	clonePrompt,
	composeSystemPrompt,
	fitText,
	maxTextChars
} from '$lib/js/promptModel/index.js';
import { newProject, cloneProject, normalizeProject } from '$lib/js/projectModel/index.js';

/** Стор: экраны проекты → проект → промпт, навыки, лимит 4000, автосохранение в IndexedDB. */
class GeneratorState {
	view = $state('projects');
	projects = $state([]);
	activeProjectId = $state(null);
	projectName = $state('');
	activePromptId = $state(null);
	promptName = $state('');
	promptKind = $state('start');
	values = $state({});
	promptSkillIds = $state([]);
	customSkills = $state([]);
	ready = $state(false);
	saving = $state(false);
	storageError = $state('');
	notice = $state('');

	limit = SYSTEM_LIMIT;
	kinds = PROMPT_KINDS;
	startGroups = START_GROUPS;
	skillCategories = SKILL_CATEGORIES;
	presetNames = PRESET_NAMES;

	#db = null;
	#commitTimer = null;
	#noticeTimer = null;

	allSkills = $derived([...SKILLS, ...this.customSkills]);
	sortedProjects = $derived([...this.projects].sort((a, b) => b.updatedAt - a.updatedAt));
	activeProject = $derived(this.projects.find((item) => item.id === this.activeProjectId) ?? null);
	prompts = $derived(this.activeProject?.prompts ?? []);

	startSelects = $derived(visibleOf(START_SELECTS, this.values));
	startTexts = $derived(visibleOf(START_TEXTS, this.values));
	scopes = $derived(patScopes(this.values));

	promptSkills = $derived(
		(this.promptSkillIds ?? []).map((id) => this.allSkills.find((skill) => skill.id === id)).filter(Boolean)
	);
	skillsNote = $derived(
		this.promptSkills.length
			? `Выбрано: ${this.promptSkills.length} · в промпте ${skillsBlock(this.promptSkills).length} симв.`
			: 'Навыки не выбраны.'
	);

	startValues = $derived({
		...this.values,
		SKILLS_LIST: skillsBlock(this.promptSkills),
		GITHUB_PAT_SCOPES: patSummary(this.values),
		GITHUB_PAT_SHORT: patShort(this.values)
	});
	startPrompt = $derived(renderPrompt(startTemplate, this.startValues));
	startMissing = $derived(unfilledKeys(startTemplate, this.startValues));

	systemResult = $derived(composeSystemPrompt({ values: this.values }, this.promptSkills));
	systemMaxText = $derived(maxTextChars(this.promptSkills));

	promptText = $derived(this.promptKind === 'system' ? this.systemResult.composed : this.startPrompt);
	promptMissing = $derived(this.promptKind === 'system' ? [] : this.startMissing);

	/** Открывает базу, поднимает проекты и навыки, восстанавливает экран. */
	async init() {
		if (this.ready) return;
		try {
			this.#db = await openDb();
			await this.#reload();
			await this.#migrateLegacy();
			const saved = (await dbGet(this.#db, 'meta', 'ui'))?.value;
			if (saved?.activeProjectId && this.projects.some((item) => item.id === saved.activeProjectId)) {
				this.activeProjectId = saved.activeProjectId;
				this.projectName = this.activeProject.name;
				this.view = 'project';
				if (saved.activePromptId && this.prompts.some((item) => item.id === saved.activePromptId)) {
					this.openPrompt(saved.activePromptId);
				}
			}
		} catch {
			this.storageError = 'IndexedDB недоступен: проекты не сохранятся после перезагрузки.';
		}
		this.ready = true;
	}

	/** Открывает проект (список промптов). */
	openProject(id) {
		const project = this.projects.find((item) => item.id === id);
		if (!project) return;
		this.#flush();
		this.activeProjectId = id;
		this.projectName = project.name;
		this.activePromptId = null;
		this.view = 'project';
		this.#persistUi();
	}

	/** Назад к списку проектов. */
	backToProjects() {
		this.#flush();
		this.activeProjectId = null;
		this.activePromptId = null;
		this.view = 'projects';
		this.#persistUi();
	}

	/** Создаёт проект и открывает его. */
	async createProject(name) {
		const project = newProject({ name });
		this.projects = [...this.projects, project];
		await this.#put('projects', project);
		this.openProject(project.id);
		this.flash('Проект создан');
	}

	/** Удаляет проект. */
	async deleteProject(id) {
		const project = this.projects.find((item) => item.id === id);
		if (!project) return;
		this.projects = this.projects.filter((item) => item.id !== id);
		if (this.activeProjectId === id) this.backToProjects();
		if (this.#db) await dbDelete(this.#db, 'projects', id);
		this.flash(`Проект «${project.name}» удалён`);
	}

	/** Дублирует проект. */
	async duplicateProject(id) {
		const project = this.projects.find((item) => item.id === id);
		if (!project) return;
		const copy = cloneProject(project);
		this.projects = [...this.projects, copy];
		await this.#put('projects', copy);
		this.flash('Копия проекта создана');
	}

	/** Переименование проекта. */
	renameProject(name) {
		const project = this.activeProject;
		const clean = String(name ?? '').trim();
		if (!project || !clean) return;
		project.name = clean;
		this.projectName = clean;
		project.updatedAt = Date.now();
		this.#saveNow();
	}

	/** Создаёт промпт выбранного типа и открывает его. */
	createPrompt({ name, kind }) {
		const clean = String(name ?? '').trim();
		const project = this.activeProject;
		if (!clean || !project) return;
		const prompt = newPrompt({
			name: clean,
			kind: kind === 'system' ? 'system' : 'start',
			values: kind === 'system' ? defaultSystemValues() : defaultStartValues()
		});
		project.prompts.push(prompt);
		project.updatedAt = Date.now();
		this.#saveNow();
		this.openPrompt(prompt.id);
	}

	/** Открывает промпт в редакторе. */
	openPrompt(id) {
		const prompt = this.prompts.find((item) => item.id === id);
		if (!prompt) return;
		this.#flush();
		this.activePromptId = id;
		this.promptKind = prompt.kind;
		this.promptName = prompt.name;
		this.values =
			prompt.kind === 'system'
				? { ...defaultSystemValues(), ...prompt.values }
				: { ...defaultStartValues(), ...prompt.values };
		this.promptSkillIds = [...prompt.skillIds];
		this.view = 'prompt';
		this.#persistUi();
	}

	/** Назад к списку промптов проекта. */
	backToProject() {
		this.#flush();
		this.activePromptId = null;
		this.view = 'project';
		this.#persistUi();
	}

	/** Удаляет промпт. */
	deletePrompt(id) {
		const project = this.activeProject;
		const prompt = project?.prompts.find((item) => item.id === id);
		if (!project || !prompt) return;
		project.prompts = project.prompts.filter((item) => item.id !== id);
		project.updatedAt = Date.now();
		if (this.activePromptId === id) this.backToProject();
		this.#saveNow();
		this.flash(`Промпт «${prompt.name}» удалён`);
	}

	/** Дублирует промпт. */
	duplicatePrompt(id) {
		const project = this.activeProject;
		const source = project?.prompts.find((item) => item.id === id);
		if (!project || !source) return;
		project.prompts.push(clonePrompt(source));
		project.updatedAt = Date.now();
		this.#saveNow();
		this.flash('Промпт продублирован');
	}

	/** Включает/выключает навык у текущего промпта (с проверкой лимита 4000). */
	toggleSkill(id) {
		if (this.promptSkillIds.includes(id)) {
			this.promptSkillIds = this.promptSkillIds.filter((item) => item !== id);
			return;
		}
		const nextIds = [...this.promptSkillIds, id];
		const nextSkills = nextIds.map((item) => this.allSkills.find((skill) => skill.id === item)).filter(Boolean);
		if (this.promptKind === 'system') {
			const check = composeSystemPrompt({ values: this.values }, nextSkills);
			if (check.over) {
				this.flash(`Не хватает ${check.total - check.limit} симв. — сократи текст`);
				return;
			}
		}
		this.promptSkillIds = nextIds;
	}

	/** Подставляет базовый системный промпт в текст (с учётом лимита и навыков). */
	applyPreset(name) {
		if (this.promptKind !== 'system') return;
		const preset = presetByName(name);
		if (!preset) {
			this.values = { ...this.values, PRESET: name };
			return;
		}
		const fitted = fitText(preset.text, this.promptSkills);
		this.values = { ...this.values, PRESET: name, TEXT: fitted };
		this.flash(fitted.length < preset.text.length ? 'Базовый промпт сокращён под лимит 4000' : 'Базовый промпт применён');
	}

	/** Добавляет свой навык. */
	async addCustomSkill(raw) {
		const skill = normalizeCustomSkill(raw);
		if (!skill) {
			this.flash('Нужны название и выжимка навыка');
			return null;
		}
		this.customSkills = [...this.customSkills, skill];
		await this.#put('skills', skill);
		this.flash(`Навык «${skill.name}» добавлен`);
		return skill.id;
	}

	/** Удаляет свой навык. */
	async deleteCustomSkill(id) {
		this.customSkills = this.customSkills.filter((skill) => skill.id !== id);
		this.promptSkillIds = this.promptSkillIds.filter((item) => item !== id);
		if (this.#db) await dbDelete(this.#db, 'skills', id);
	}

	/** Копирует текст в буфер. */
	async copy(text) {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			const area = document.createElement('textarea');
			area.value = text;
			area.style.position = 'fixed';
			area.style.opacity = '0';
			document.body.appendChild(area);
			area.select();
			document.execCommand('copy');
			area.remove();
		}
		this.flash('Скопировано в буфер');
	}

	/** Скачивает текст файлом. */
	download(text, filename) {
		const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	}

	/** Имя файла: slug + суффикс. */
	filenameFor(base, suffix) {
		return slugify(base || 'prompt') + suffix;
	}

	/** Экспорт всех проектов и своих навыков. */
	exportAll() {
		const payload = {
			app: 'syntx-start-prompt',
			version: 2,
			projects: $state.snapshot(this.projects),
			skills: $state.snapshot(this.customSkills)
		};
		const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = 'syntx-projects.json';
		link.click();
		URL.revokeObjectURL(url);
	}

	/** Импорт проектов и навыков из JSON. */
	async importAll(file) {
		if (!file) return;
		try {
			const parsed = JSON.parse(await file.text());
			const rawProjects = Array.isArray(parsed) ? parsed : parsed?.projects;
			const rawSkills = Array.isArray(parsed?.skills) ? parsed.skills : [];
			let projects = 0;
			let skills = 0;
			for (const item of Array.isArray(rawProjects) ? rawProjects : []) {
				const project = normalizeProject(item);
				if (!project) continue;
				this.projects = [...this.projects, project];
				await this.#put('projects', project);
				projects += 1;
			}
			for (const item of rawSkills) {
				const skill = normalizeCustomSkill(item);
				if (!skill || this.customSkills.some((existing) => existing.id === skill.id)) continue;
				this.customSkills = [...this.customSkills, skill];
				await this.#put('skills', skill);
				skills += 1;
			}
			this.flash(`Импортировано: проектов — ${projects}, навыков — ${skills}`);
		} catch {
			this.flash('Не удалось импортировать JSON');
		}
	}

	/** Короткое уведомление. */
	flash(message) {
		this.notice = message;
		clearTimeout(this.#noticeTimer);
		this.#noticeTimer = setTimeout(() => (this.notice = ''), 2600);
	}

	/** Следит за черновиком промпта (вызывается из $effect). */
	trackDraft() {
		if (!this.ready || this.view !== 'prompt' || !this.activePromptId) return;
		JSON.stringify([this.promptName, this.values, this.promptSkillIds]);
		this.#scheduleCommit();
	}

	/** Переносит черновик в проект и пишет в IndexedDB. */
	commitDraft() {
		const project = this.activeProject;
		if (!project || !this.activePromptId) return;
		const now = Date.now();
		const index = project.prompts.findIndex((item) => item.id === this.activePromptId);
		const prev = index >= 0 ? project.prompts[index] : null;
		const next = {
			id: this.activePromptId,
			name: this.promptName.trim() || prev?.name || 'Промпт',
			kind: this.promptKind,
			values: { ...this.values },
			skillIds: [...this.promptSkillIds],
			createdAt: prev?.createdAt ?? now,
			updatedAt: now
		};
		if (index >= 0) project.prompts[index] = next;
		else project.prompts.push(next);
		project.updatedAt = now;
		this.#saveNow();
	}

	#scheduleCommit() {
		this.saving = true;
		clearTimeout(this.#commitTimer);
		this.#commitTimer = setTimeout(() => {
			this.commitDraft();
			this.saving = false;
		}, 350);
	}

	#saveNow() {
		const project = this.activeProject;
		if (!project || !this.#db) return;
		dbPut(this.#db, 'projects', $state.snapshot(project)).catch(() => {
			this.storageError = 'Не удалось сохранить проект в IndexedDB.';
		});
	}

	#flush() {
		clearTimeout(this.#commitTimer);
		this.saving = false;
		if (this.activePromptId) this.commitDraft();
	}

	#persistUi() {
		if (!this.#db) return;
		dbPut(this.#db, 'meta', {
			key: 'ui',
			value: { activeProjectId: this.activeProjectId, activePromptId: this.activePromptId }
		}).catch(() => {});
	}

	async #put(store, value) {
		if (!this.#db) return;
		await dbPut(this.#db, store, $state.snapshot(value));
	}

	async #reload() {
		const projects = await dbGetAll(this.#db, 'projects');
		this.projects = projects.map(normalizeProject).filter(Boolean);
		const skills = await dbGetAll(this.#db, 'skills');
		this.customSkills = skills.map(normalizeCustomSkill).filter(Boolean);
	}

	/** Одноразовая миграция: сеты v1 → проекты. */
	async #migrateLegacy() {
		if (!this.#db) return;
		if ((await dbGet(this.#db, 'meta', 'legacyMigrated'))?.value) return;
		let sets = [];
		try {
			sets = await dbGetAll(this.#db, 'sets');
		} catch {
			sets = [];
		}
		for (const raw of sets) {
			const project = newProject({ name: raw.name || 'Импорт из старой версии' });
			project.prompts.push({
				id: newPromptId(),
				name: raw.name || (raw.kind === 'system' ? 'Системный промпт' : 'Стартовый промпт'),
				kind: raw.kind === 'system' ? 'system' : 'start',
				values: raw.values ?? {},
				skillIds: [],
				createdAt: Date.now(),
				updatedAt: Date.now()
			});
			this.projects = [...this.projects, project];
			await this.#put('projects', project);
		}
		await dbPut(this.#db, 'meta', { key: 'legacyMigrated', value: true });
	}
}

export const generatorState = new GeneratorState();
export default generatorState;

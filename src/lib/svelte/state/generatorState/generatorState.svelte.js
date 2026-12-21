import { START_GROUPS, START_SELECTS, START_TEXTS, defaultStartValues } from '$lib/js/startFields/index.js';
import { SYSTEM_GROUPS, SYSTEM_SELECTS, SYSTEM_TEXTS, defaultSystemValues } from '$lib/js/systemFields/index.js';
import { visibleOf } from '$lib/js/fieldVisibility/index.js';
import { renderPrompt, unfilledKeys } from '$lib/js/renderPrompt/index.js';
import { startTemplate, systemTemplate } from '$lib/js/templates/index.js';
import { patScopes, patSummary, patShort } from '$lib/js/patScopes/index.js';
import { slugify } from '$lib/js/slugify/index.js';
import { openDb, dbGet, dbGetAll, dbPut, dbDelete } from '$lib/js/idb/index.js';
import { createSet, patchSet, normalizeSet } from '$lib/js/setFactory/index.js';

const KINDS = ['start', 'system'];
const LEGACY_KEY = 'syntx-workflow.constructor.v2';

/** Стор генератора: два промпта, сеты в IndexedDB, черновик и производные значения. */
class GeneratorState {
	tab = $state('start');
	startValues = $state(defaultStartValues());
	systemValues = $state(defaultSystemValues());
	sets = $state([]);
	activeSetId = $state(null);
	setName = $state('');
	ready = $state(false);
	storageError = $state('');
	copied = $state(false);
	notice = $state('');

	#db = null;
	#copyTimer = null;
	#noticeTimer = null;

	values = $derived(this.tab === 'start' ? this.startValues : this.systemValues);
	groups = $derived(this.tab === 'start' ? START_GROUPS : SYSTEM_GROUPS);
	selects = $derived(
		this.tab === 'start' ? visibleOf(START_SELECTS, this.startValues) : visibleOf(SYSTEM_SELECTS, this.systemValues)
	);
	texts = $derived(
		this.tab === 'start' ? visibleOf(START_TEXTS, this.startValues) : visibleOf(SYSTEM_TEXTS, this.systemValues)
	);

	startPromptValues = $derived({
		...this.startValues,
		GITHUB_PAT_SCOPES: patSummary(this.startValues),
		GITHUB_PAT_SHORT: patShort(this.startValues)
	});
	startPrompt = $derived(renderPrompt(startTemplate, this.startPromptValues));
	startMissing = $derived(unfilledKeys(startTemplate, this.startPromptValues));
	systemPrompt = $derived(renderPrompt(systemTemplate, this.systemValues));
	systemMissing = $derived(unfilledKeys(systemTemplate, this.systemValues));

	currentPrompt = $derived(this.tab === 'start' ? this.startPrompt : this.systemPrompt);
	missing = $derived(this.tab === 'start' ? this.startMissing : this.systemMissing);
	scopes = $derived(patScopes(this.startValues));

	visibleSets = $derived(
		this.sets.filter((set) => set.kind === this.tab).sort((a, b) => b.updatedAt - a.updatedAt)
	);
	activeSet = $derived(this.sets.find((set) => set.id === this.activeSetId) ?? null);
	dirty = $derived.by(() => {
		const set = this.activeSet;
		if (!set || set.kind !== this.tab) return true;
		return JSON.stringify(set.values) !== JSON.stringify(this.values);
	});

	/** Открывает IndexedDB, поднимает сеты, черновик и последнюю вкладку. */
	async init() {
		if (this.ready) return;
		try {
			this.#db = await openDb();
			await this.#reloadSets();
			const draft = await dbGet(this.#db, 'meta', 'draft');
			const last = await dbGet(this.#db, 'meta', 'last');
			if (draft?.value) {
				this.startValues = { ...defaultStartValues(), ...(draft.value.start ?? {}) };
				this.systemValues = { ...defaultSystemValues(), ...(draft.value.system ?? {}) };
			}
			if (last?.value) {
				if (KINDS.includes(last.value.tab)) this.tab = last.value.tab;
				if (last.value.activeSetId) this.activeSetId = last.value.activeSetId;
			}
			const active = this.activeSet;
			if (active) {
				this.#loadInto(active);
			} else if (!draft?.value && this.sets.length === 0) {
				await this.#migrateLegacyDraft();
			}
		} catch {
			this.storageError = 'IndexedDB недоступен: сеты не сохранятся после перезагрузки.';
		}
		this.ready = true;
	}

	/** Сохраняет черновик обоих промптов и последнее положение (вызывается из $effect). */
	persist() {
		if (!this.ready || !this.#db) return;
		const draft = {
			start: { ...this.startValues },
			system: { ...this.systemValues }
		};
		const last = { tab: this.tab, activeSetId: this.activeSetId };
		dbPut(this.#db, 'meta', { key: 'draft', value: draft }).catch(() => {});
		dbPut(this.#db, 'meta', { key: 'last', value: last }).catch(() => {});
	}

	/** Показывает короткое уведомление на пару секунд. */
	flash(message) {
		this.notice = message;
		clearTimeout(this.#noticeTimer);
		this.#noticeTimer = setTimeout(() => (this.notice = ''), 2400);
	}

	/** Переключает вкладку: стартовый или системный промпт. */
	switchTab(tab) {
		if (!KINDS.includes(tab) || tab === this.tab) return;
		this.tab = tab;
		this.activeSetId = null;
		this.setName = '';
	}

	/** Новый черновик текущей вкладки: сбрасывает значения и отвязывает сет. */
	newSet() {
		this.activeSetId = null;
		this.setName = '';
		if (this.tab === 'start') this.startValues = defaultStartValues();
		else this.systemValues = defaultSystemValues();
	}

	/** Сбрасывает поля текущей вкладки к дефолтам. */
	resetCurrent() {
		this.newSet();
		this.flash('Значения сброшены');
	}

	/** Загружает сет в форму и открывает его вкладку. */
	selectSet(id) {
		const set = this.sets.find((item) => item.id === id);
		if (!set) return;
		this.tab = set.kind;
		this.activeSetId = set.id;
		this.#loadInto(set);
	}

	/** Создаёт сет или обновляет активный. */
	async saveSet() {
		if (!this.#db) return;
		const existing = this.activeSet?.kind === this.tab ? this.activeSet : null;
		if (existing) {
			const updated = patchSet(existing, {
				name: (this.setName || existing.name).trim(),
				values: { ...this.values }
			});
			await dbPut(this.#db, 'sets', updated);
			this.activeSetId = updated.id;
			this.setName = updated.name;
			await this.#reloadSets();
			this.flash('Сет обновлён');
			return;
		}
		const created = createSet({ name: this.setName, kind: this.tab, values: { ...this.values } });
		await dbPut(this.#db, 'sets', created);
		this.activeSetId = created.id;
		this.setName = created.name;
		await this.#reloadSets();
		this.flash('Сет сохранён');
	}

	/** Удаляет сет по id. */
	async deleteSet(id) {
		if (!this.#db) return;
		const set = this.sets.find((item) => item.id === id);
		if (!set) return;
		await dbDelete(this.#db, 'sets', id);
		if (this.activeSetId === id) this.activeSetId = null;
		await this.#reloadSets();
		this.flash(`Сет «${set.name}» удалён`);
	}

	/** Дублирует сет с пометкой «копия». */
	async duplicateSet(id) {
		if (!this.#db) return;
		const set = this.sets.find((item) => item.id === id);
		if (!set) return;
		const copy = createSet({ name: `${set.name} (копия)`, kind: set.kind, values: set.values });
		await dbPut(this.#db, 'sets', copy);
		await this.#reloadSets();
		this.flash('Копия создана');
	}

	/** Копирует текущий промпт в буфер обмена. */
	async copyPrompt() {
		const text = this.currentPrompt;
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
		this.copied = true;
		clearTimeout(this.#copyTimer);
		this.#copyTimer = setTimeout(() => (this.copied = false), 1800);
	}

	/** Скачивает текущий промпт файлом .md. */
	downloadPrompt() {
		const base = slugify(this.setName || this.activeSet?.name || this.tab);
		const suffix = this.tab === 'start' ? '-start-prompt.md' : '-system-prompt.md';
		const blob = new Blob([this.currentPrompt], { type: 'text/markdown;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = base + suffix;
		link.click();
		URL.revokeObjectURL(url);
	}

	/** Экспортирует все сеты в JSON-файл. */
	exportSets() {
		const payload = {
			app: 'syntx-start-prompt',
			version: 1,
			exportedAt: new Date().toISOString(),
			sets: this.sets
		};
		const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = 'syntx-sets.json';
		link.click();
		URL.revokeObjectURL(url);
	}

	/** Импортирует сеты из JSON-файла (объект с полем sets или просто массив). */
	async importSets(file) {
		if (!file || !this.#db) return;
		try {
			const parsed = JSON.parse(await file.text());
			const raw = Array.isArray(parsed) ? parsed : parsed?.sets;
			if (!Array.isArray(raw)) throw new Error('bad format');
			let count = 0;
			for (const item of raw) {
				const set = normalizeSet(item);
				if (!set) continue;
				await dbPut(this.#db, 'sets', set);
				count += 1;
			}
			if (!count) throw new Error('empty');
			await this.#reloadSets();
			this.flash(`Импортировано сетов: ${count}`);
		} catch {
			this.flash('Не удалось импортировать: нужен JSON с массивом sets');
		}
	}

	#loadInto(set) {
		this.setName = set.name;
		if (set.kind === 'start') this.startValues = { ...defaultStartValues(), ...set.values };
		else this.systemValues = { ...defaultSystemValues(), ...set.values };
	}

	async #reloadSets() {
		const raw = await dbGetAll(this.#db, 'sets');
		this.sets = raw.map(normalizeSet).filter(Boolean);
	}

	/** Одноразовая миграция значений из localStorage старой версии конструктора. */
	async #migrateLegacyDraft() {
		if (typeof localStorage === 'undefined') return;
		let parsed = null;
		try {
			const raw = localStorage.getItem(LEGACY_KEY);
			if (raw) parsed = JSON.parse(raw);
		} catch {
			return;
		}
		if (!parsed || typeof parsed !== 'object') return;
		const values = { ...defaultStartValues(), ...parsed };
		const set = createSet({ name: 'Импорт из старой версии', kind: 'start', values });
		await dbPut(this.#db, 'sets', set);
		await this.#reloadSets();
		this.tab = 'start';
		this.activeSetId = set.id;
		this.startValues = values;
		this.setName = set.name;
	}
}

export const generatorState = new GeneratorState();
export default generatorState;

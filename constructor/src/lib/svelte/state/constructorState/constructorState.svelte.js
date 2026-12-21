import { SELECTS, TEXTS, defaultValues, visibleOf } from '$lib/js/fieldCatalog/index.js';
import { renderPrompt, unfilledKeys } from '$lib/js/renderPrompt/index.js';
import { promptTemplate } from '$lib/js/promptTemplate/index.js';
import { patScopes, patSummary, patShort } from '$lib/js/patScopes/index.js';
import { slugify } from '$lib/js/slugify/index.js';

const STORAGE_KEY = 'syntx-workflow.constructor.v2';

/** Стор конструктора: значения формы, производные промпт/права PAT и персистентность в localStorage. */
class ConstructorState {
	values = $state(defaultValues());
	hydrated = $state(false);
	copied = $state(false);

	promptValues = $derived({
		...this.values,
		GITHUB_PAT_SCOPES: patSummary(this.values),
		GITHUB_PAT_SHORT: patShort(this.values)
	});
	prompt = $derived(renderPrompt(promptTemplate, this.promptValues));
	missing = $derived(unfilledKeys(promptTemplate, this.promptValues));
	scopes = $derived(patScopes(this.values));
	selects = $derived(visibleOf(SELECTS, this.values));
	texts = $derived(visibleOf(TEXTS, this.values));

	#copyTimer = null;

	/** Поднимает значения из localStorage (вызывается в onMount страницы). */
	init() {
		if (typeof localStorage === 'undefined') return;
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) this.values = { ...defaultValues(), ...JSON.parse(raw) };
		} catch {
			/* битый localStorage — стартуем с дефолтов */
		}
		this.hydrated = true;
	}

	/** Сохраняет значения формы в localStorage. */
	persist() {
		if (!this.hydrated || typeof localStorage === 'undefined') return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.values));
		} catch {
			/* приватный режим или переполнение */
		}
	}

	/** Сбрасывает форму к значениям по умолчанию. */
	reset() {
		this.values = defaultValues();
	}

	/** Копирует готовый промпт в буфер обмена и мигает «Скопировано». */
	async copyPrompt() {
		const text = this.prompt;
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

	/** Скачивает готовый промпт файлом <slug>-prompt.md. */
	downloadPrompt() {
		const blob = new Blob([this.prompt], { type: 'text/markdown;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `${slugify(this.values.PROJECT_NAME)}-prompt.md`;
		link.click();
		URL.revokeObjectURL(url);
	}
}

export const constructorState = new ConstructorState();
export default constructorState;

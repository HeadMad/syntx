/** Подстановка значений в шаблон промпта: условные блоки {{#if FLAG}}…{{/if}} и плейсхолдеры {{KEY}}. */

const BLOCK = /\{\{#if ([A-Z0-9_]+)\}\}([\s\S]*?)\{\{\/if\}\}/g;
const PLACEHOLDER = /\{\{([A-Z0-9_]+)\}\}/g;

/** Флаги условий для условных блоков шаблонов, вычисляются из значений формы. */
export function promptFlags(values) {
	const deploy = String(values.DEPLOY ?? '');
	const examples = String(values.MODEL_EXAMPLES ?? '').trim();
	return {
		DEPLOY_PAGES: deploy.startsWith('GitHub Pages'),
		DEPLOY_VPS: deploy.startsWith('VPS'),
		DEPLOY_HOSTED: deploy === 'Vercel' || deploy === 'Netlify',
		GITHUB_PRIVATE: String(values.VISIBILITY ?? '').startsWith('Приватный'),
		MODEL_EXAMPLES: examples !== '' && examples !== '—'
	};
}

function resolveBlocks(template, flags) {
	return template.replace(BLOCK, (_, key, body) => (flags[key] ? body : ''));
}

/** Возвращает текст шаблона: активные условные блоки оставлены, {{KEY}} заменены значениями. */
export function renderPrompt(template, values) {
	const active = resolveBlocks(template, promptFlags(values));
	return active.replace(PLACEHOLDER, (_, key) => {
		const value = values[key];
		return value === undefined || value === null ? '' : String(value);
	});
}

/** Список плейсхолдеров активных блоков шаблона, для которых не задано непустое значение. */
export function unfilledKeys(template, values) {
	const active = resolveBlocks(template, promptFlags(values));
	const missing = new Set();
	for (const match of active.matchAll(PLACEHOLDER)) {
		const value = values[match[1]];
		if (value === undefined || value === null || String(value).trim() === '') missing.add(match[1]);
	}
	return [...missing];
}

/** Подстановка значений в шаблон промпта: блоки {{#if FLAG}}…{{/if}} и плейсхолдеры {{KEY}}. */

const BLOCK = /\{\{#if ([A-Z0-9_]+)\}\}([\s\S]*?)\{\{\/if\}\}/g;
const PLACEHOLDER = /\{\{([A-Z0-9_]+)\}\}/g;

/** Флаги условных блоков шаблонов по значениям формы. */
export function promptFlags(values) {
	const deploy = String(values.DEPLOY ?? '');
	return {
		DEPLOY_PAGES: deploy.startsWith('GitHub Pages'),
		DEPLOY_VPS: deploy.startsWith('VPS'),
		DEPLOY_HOSTED: deploy === 'Vercel' || deploy === 'Netlify',
		GITHUB_PRIVATE: String(values.VISIBILITY ?? '').startsWith('Приватный'),
		HAS_SKILLS: String(values.SKILLS_LIST ?? '').trim() !== ''
	};
}

function resolveBlocks(template, flags) {
	return template.replace(BLOCK, (_, key, body) => (flags[key] ? body : ''));
}

/** Текст шаблона с активными блоками и подставленными значениями. */
export function renderPrompt(template, values) {
	const active = resolveBlocks(template, promptFlags(values));
	return active.replace(PLACEHOLDER, (_, key) => {
		const value = values[key];
		return value === undefined || value === null ? '' : String(value);
	});
}

/** Плейсхолдеры активных блоков без непустого значения. */
export function unfilledKeys(template, values) {
	const active = resolveBlocks(template, promptFlags(values));
	const missing = new Set();
	for (const match of active.matchAll(PLACEHOLDER)) {
		const value = values[match[1]];
		if (value === undefined || value === null || String(value).trim() === '') missing.add(match[1]);
	}
	return [...missing];
}

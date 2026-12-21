/** Подстановка значений в шаблон промпта вида {{KEY}} и вспомогательные функции. */

const PLACEHOLDER = /\{\{([A-Z0-9_]+)\}\}/g;

/** Возвращает текст шаблона, в котором {{KEY}} заменены значениями; неизвестные ключи → пустая строка. */
export function renderPrompt(template, values) {
	return template.replace(PLACEHOLDER, (_, key) => {
		const value = values[key];
		return value === undefined || value === null ? '' : String(value);
	});
}

/** Список плейсхолдеров шаблона, для которых не задано непустое значение. */
export function unfilledKeys(template, values) {
	const missing = new Set();
	for (const match of template.matchAll(PLACEHOLDER)) {
		const value = values[match[1]];
		if (value === undefined || value === null || String(value).trim() === '') missing.add(match[1]);
	}
	return [...missing];
}

/** Безопасное имя файла из названия проекта. */
export function slugify(text) {
	const slug = String(text || '')
		.toLowerCase()
		.replace(/[^a-z0-9а-яё]+/gi, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'project';
}

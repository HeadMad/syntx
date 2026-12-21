/** Безопасное имя файла из строки: латиница, цифры, кириллица → дефисы. */

export function slugify(text) {
	const slug = String(text || '')
		.toLowerCase()
		.replace(/[^a-z0-9а-яё]+/gi, '-')
		.replace(/^-+|-+$/g, '');
	return slug || 'project';
}

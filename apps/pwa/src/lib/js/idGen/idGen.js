/** Генератор коротких уникальных id для проектов, модулей и пользовательских ролей. */

/** Новый id с префиксом: newId('prj') → prj-xxxx. */
export function newId(prefix = 'id') {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) {
		return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
	}
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

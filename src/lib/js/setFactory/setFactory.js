/** Фабрика и нормализация сетов промптов: id, вид (start | system), значения, метки времени. */

/** Генерирует уникальный id сета. */
export function newSetId() {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
	return 'set-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

/** Название сета по умолчанию для вида промпта. */
export function defaultSetName(kind) {
	return kind === 'system' ? 'Системный промпт' : 'Стартовый промпт';
}

/** Создаёт новый сет. */
export function createSet({ name, kind, values }) {
	const now = Date.now();
	return {
		id: newSetId(),
		name: (name || '').trim() || defaultSetName(kind),
		kind,
		values: { ...values },
		createdAt: now,
		updatedAt: now
	};
}

/** Возвращает копию сета с применёнными изменениями и свежим updatedAt. */
export function patchSet(set, patch) {
	return {
		...set,
		...patch,
		name: (patch.name ?? set.name).trim() || set.name,
		values: patch.values ? { ...patch.values } : set.values,
		updatedAt: Date.now()
	};
}

/** Приводит произвольный объект (из импорта или хранилища) к валидному сету или null. */
export function normalizeSet(raw) {
	if (!raw || typeof raw !== 'object') return null;
	if (raw.kind !== 'start' && raw.kind !== 'system') return null;
	if (!raw.values || typeof raw.values !== 'object') return null;
	const values = {};
	for (const [key, value] of Object.entries(raw.values)) {
		values[key] = typeof value === 'string' ? value : String(value ?? '');
	}
	const now = Date.now();
	return {
		id: typeof raw.id === 'string' && raw.id ? raw.id : newSetId(),
		name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : defaultSetName(raw.kind),
		kind: raw.kind,
		values,
		createdAt: Number(raw.createdAt) || now,
		updatedAt: Number(raw.updatedAt) || now
	};
}

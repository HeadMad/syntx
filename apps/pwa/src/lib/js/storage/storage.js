/** Безопасная обёртка localStorage: JSON-чтение и запись без падений в приватном режиме. */

/** Читает JSON по ключу или возвращает fallback. */
export function readJson(key, fallback = null) {
	try {
		const raw = localStorage.getItem(key);
		return raw ? JSON.parse(raw) : fallback;
	} catch {
		return fallback;
	}
}

/** Пишет значение как JSON; возвращает true при успехе. */
export function writeJson(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
		return true;
	} catch {
		return false;
	}
}

/** Удаляет ключ. */
export function removeKey(key) {
	try {
		localStorage.removeItem(key);
	} catch {
		/* ignore */
	}
}

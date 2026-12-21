/** Обёртка над IndexedDB v2: проекты, свои навыки и мета (старый стор sets остаётся для миграции). */

const DB_NAME = 'syntx-start-prompt';
const DB_VERSION = 2;
const STORE_KEYS = { projects: 'id', skills: 'id', meta: 'key', sets: 'id' };

/** Открывает базу и создаёт недостающие хранилища. */
export function openDb() {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === 'undefined') {
			reject(new Error('IndexedDB недоступен'));
			return;
		}
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.onupgradeneeded = () => {
			const db = request.result;
			for (const [store, keyPath] of Object.entries(STORE_KEYS)) {
				if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath });
			}
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
}

function run(db, store, mode, action) {
	return new Promise((resolve, reject) => {
		const tx = db.transaction(store, mode);
		const request = action(tx.objectStore(store));
		tx.oncomplete = () => resolve(request ? request.result : undefined);
		tx.onerror = () => reject(tx.error);
		tx.onabort = () => reject(tx.error);
	});
}

/** Возвращает все записи хранилища. */
export function dbGetAll(db, store) {
	return run(db, store, 'readonly', (s) => s.getAll());
}

/** Возвращает одну запись по ключу (или undefined). */
export function dbGet(db, store, key) {
	return run(db, store, 'readonly', (s) => s.get(key));
}

/** Записывает значение (создаёт или перезаписывает). */
export function dbPut(db, store, value) {
	return run(db, store, 'readwrite', (s) => s.put(value));
}

/** Удаляет запись по ключу. */
export function dbDelete(db, store, key) {
	return run(db, store, 'readwrite', (s) => s.delete(key));
}

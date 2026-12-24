/** Кодирование конфигурации проекта в URL-хэш (#cfg=...) и обратно, без сервера. */

const PREFIX = '#cfg=';

/** JSON → base64url (UTF-8). */
export function encodeConfig(config) {
	const json = JSON.stringify(config);
	const bytes = new TextEncoder().encode(json);
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → JSON или null. */
export function decodeConfig(value) {
	try {
		const normalized = String(value).replace(/-/g, '+').replace(/_/g, '/');
		const binary = atob(normalized);
		const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
		return JSON.parse(new TextDecoder().decode(bytes));
	} catch {
		return null;
	}
}

/** Достаёт конфигурацию из location.hash или null. */
export function readHashConfig(hash) {
	if (!hash || !hash.startsWith(PREFIX)) return null;
	return decodeConfig(hash.slice(PREFIX.length));
}

/** Собирает ссылку вида https://host/path/#cfg=... */
export function buildShareUrl(baseUrl, config) {
	const clean = String(baseUrl).replace(/#.*$/, '');
	return `${clean}${PREFIX}${encodeConfig(config)}`;
}

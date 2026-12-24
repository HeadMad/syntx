/** Копирование текста в буфер обмена с фолбэком для старых браузеров. */

/** Копирует текст; возвращает true при успехе. */
export async function copyText(text) {
	const value = String(text ?? '');
	try {
		await navigator.clipboard.writeText(value);
		return true;
	} catch {
		try {
			const area = document.createElement('textarea');
			area.value = value;
			area.style.position = 'fixed';
			area.style.opacity = '0';
			document.body.appendChild(area);
			area.select();
			const ok = document.execCommand('copy');
			area.remove();
			return ok;
		} catch {
			return false;
		}
	}
}

/** Общие помощники интерфейса расширения. */

export const esc = (value) =>
	String(value ?? '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

/** Иконка Material Symbols (локальный шрифт, без эмодзи). */
export const icon = (name, size = 20, extra = '') =>
	`<span class="micon ${extra}" style="font-size:${Number(size) || 20}px" aria-hidden="true">${esc(name)}</span>`;

export const fmtTime = (ts) =>
	ts ? new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function normalizeUrl(url) {
	try {
		const parsed = new URL(url);
		const path = parsed.pathname.replace(/\/+$/, '');
		return `${parsed.origin}${path || '/'}`;
	} catch {
		return '';
	}
}

export const DEFAULT_LAYOUT = { mode: 'popup', side: 'right', width: 380, panelOpen: true };

export function normalizeLayout(raw) {
	const layout = raw && typeof raw === 'object' ? raw : {};
	return {
		mode: ['popup', 'side', 'embedded'].includes(layout.mode) ? layout.mode : 'popup',
		side: layout.side === 'left' ? 'left' : 'right',
		width: Math.min(900, Math.max(300, Number(layout.width) || DEFAULT_LAYOUT.width)),
		panelOpen: layout.panelOpen !== false
	};
}

export const FEATURE_LABELS = {
	thinking: 'Размышления',
	planning: 'Планирование',
	deep_research: 'Deep research',
	vision: 'Зрение',
	tools: 'Инструменты'
};

/** Чтение/запись значения по пути вида settings.models.0.name. */
export function setByPath(target, path, value) {
	const keys = String(path).split('.');
	let node = target;
	for (let i = 0; i < keys.length - 1; i += 1) {
		const key = keys[i];
		if (node[key] === undefined || node[key] === null || typeof node[key] !== 'object') {
			node[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};
		}
		node = node[key];
	}
	node[keys[keys.length - 1]] = value;
}

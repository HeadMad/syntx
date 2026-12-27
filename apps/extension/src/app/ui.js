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

/**
 * Окно расширения одно — плавающее окно прямо на странице (iframe в content script).
 * Геометрия: x/y — левый верхний угол в пикселях вьюпорта (null — по умолчанию справа сверху),
 * width/height — размеры плавающего окна, snapped — 'left' | 'right' (прилипло к краю и
 * растянуто на всю высоту), docked — пристыкованное окно встроено в макет страницы
 * (страница сжимается на его ширину), panelOpen — открыто ли окно.
 */
export const MIN_PANEL_W = 320;
export const MIN_PANEL_H = 360;
export const DEFAULT_LAYOUT = { x: null, y: null, width: 420, height: 620, snapped: null, docked: false, panelOpen: false };

const clampNum = (value, min, max) => Math.min(Math.max(value, min), max);
const toInt = (value, fallback) =>
	value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? fallback : Math.round(Number(value));

export function normalizeLayout(raw) {
	const layout = raw && typeof raw === 'object' ? raw : {};
	const legacy = !('snapped' in layout) && ['popup', 'side', 'embedded'].includes(layout.mode);
	let snapped = layout.snapped === 'left' || layout.snapped === 'right' ? layout.snapped : null;
	if (legacy && layout.mode === 'embedded' && (layout.side === 'left' || layout.side === 'right')) snapped = layout.side;
	return {
		x: toInt(layout.x, null),
		y: toInt(layout.y, null),
		width: clampNum(toInt(layout.width, legacy && layout.mode === 'popup' ? 400 : DEFAULT_LAYOUT.width), MIN_PANEL_W, 1600),
		height: clampNum(toInt(layout.height, DEFAULT_LAYOUT.height), MIN_PANEL_H, 4000),
		snapped,
		docked: Boolean(snapped) && layout.docked === true,
		panelOpen: legacy ? layout.mode === 'embedded' && layout.panelOpen === true : layout.panelOpen === true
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

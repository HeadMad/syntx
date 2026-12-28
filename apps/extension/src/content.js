/**
 * Content script: живёт на странице чата.
 * — сообщает фону о новых ответах нейросети;
 * — вводит задачи в поле ввода и отправляет их;
 * — пикер элемента (подсветка аутлайном, клик → CSS-селектор);
 * — контроль переписки (подсчёт и удаление лишних сообщений из DOM);
 * — переключение модели на странице (best-effort по селекторам);
 * — единственное отображение расширения — плавающее окно (ифрейм) на странице:
 *   перетаскивается за шапку, меняет размер курсором за грани/углы,
 *   у левого/правого края прилипает и растягивается на всю высоту (как окна в Windows).
 * Остальная часть (чтение ответов, ввод задач) работает только на странице, привязанной к проекту.
 */
(() => {
	if (window.top !== window) return;

	const BLOCK_RE = /```(?:syntx|syntx-commands?)\s*([\s\S]*?)```/gi;
	const INLINE_RE = /\[\[\s*syntx\s*:\s*([\s\S]*?)\]\]/gi;
	const BADGE_ID = 'syntx-agent-badge';
	const PANEL_ID = 'syntx-agent-panel';
	const PICKER_OUTLINE_ID = 'syntx-picker-outline';
	const DEFAULT_LAYOUT = { x: null, y: null, width: 420, height: 620, mode: 'window', side: 'right', snapped: null, docked: false, panelOpen: false };
	const MIN_PANEL_W = 320;
	const MIN_PANEL_H = 360;
	const SNAP_ZONE = 28; // px от левого/правого края — зона прилипания
	const DRAG_HEADER_H = 54; // высота шапки iframe, за которую тянем окно
	const DRAG_HEADER_RIGHT = 96; // справа в шапке — кнопки, их не перекрываем (уточняется из iframe)

	let binding = null;
	let project = null;
	let panelAllowed = true;
	let settings = null;
	let layout = normalizeLayout(null);
	let observer = null;
	let scanTimer = null;
	let lastHref = location.href;
	let picker = null;
	const seen = new Set();

	/**
	 * Геометрия и режим окна:
	 * x/y — угол во вьюпорте (null — по умолчанию справа сверху), width/height — размеры плавающего окна;
	 * mode — вкладка: 'window' (свободно перемещаемое окно на странице) | 'sidebar' (прилипшее к краю);
	 * side — сторона для сайдбара, snapped — 'left' | 'right' (наплыв поверх страницы на всю высоту);
	 * docked — окно вынесено в боковую колонку браузера (chrome.sidePanel), на странице его нет.
	 */
	function normalizeLayout(raw) {
		const value = raw && typeof raw === 'object' ? raw : {};
		const legacyMode = legacyLayoutMode(value);
		let snapped = value.snapped === 'left' || value.snapped === 'right' ? value.snapped : null;
		let mode = value.mode === 'sidebar' || value.mode === 'window' ? value.mode : null;
		let side = value.side === 'left' || value.side === 'right' ? value.side : null;
		if (legacyMode) {
			mode = legacyMode === 'embedded' ? 'sidebar' : 'window';
			if (legacyMode === 'embedded' && (value.side === 'left' || value.side === 'right')) snapped = value.side;
		}
		if (!mode) mode = snapped ? 'sidebar' : 'window';
		side = side ?? snapped ?? DEFAULT_LAYOUT.side;
		snapped = mode === 'sidebar' ? snapped ?? side : null;
		return {
			x: toInt(value.x, null),
			y: toInt(value.y, null),
			width: clampNum(toInt(value.width, legacyMode === 'popup' ? 400 : DEFAULT_LAYOUT.width), MIN_PANEL_W, 1600),
			height: clampNum(toInt(value.height, DEFAULT_LAYOUT.height), MIN_PANEL_H, 4000),
			mode,
			side,
			snapped,
			docked: mode === 'sidebar' && Boolean(snapped) && value.docked === true,
			panelOpen: legacyMode ? legacyMode === 'embedded' && value.panelOpen === true : value.panelOpen === true,
			page: String(value.page ?? '')
		};
	}

	/** Старые установки хранили mode: popup | side | embedded. */
	function legacyLayoutMode(value) {
		if ('snapped' in value || 'mode' in value && !['popup', 'side', 'embedded'].includes(value.mode)) return null;
		return ['popup', 'side', 'embedded'].includes(value.mode) ? value.mode : null;
	}

	function clampNum(value, min, max) {
		return Math.min(Math.max(value, min), max);
	}

	function toInt(value, fallback) {
		if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return fallback;
		return Math.round(Number(value));
	}

	// ---------- общие утилиты ----------
	function hash(text) {
		let h = 5381;
		for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
		return String(h);
	}

	function isVisible(el) {
		if (!el || !el.getBoundingClientRect) return false;
		const rect = el.getBoundingClientRect();
		if (rect.width < 8 || rect.height < 8) return false;
		const style = getComputedStyle(el);
		return style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) !== 0;
	}

	function selectorFrom(key, fallback = '') {
		const value = binding?.selectors?.[key];
		return typeof value === 'string' && value.trim() ? value.trim() : fallback;
	}

	function sleep(ms) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}

	// ---------- ввод и отправка ----------
	function pickInput() {
		const custom = selectorFrom('input');
		if (custom) {
			const el = document.querySelector(custom);
			if (el) return el;
		}
		const candidates = [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""], [role="textbox"]')].filter(isVisible);
		return candidates[candidates.length - 1] ?? null;
	}

	function pickSend() {
		const custom = selectorFrom('send');
		if (custom) {
			const el = document.querySelector(custom);
			if (el) return el;
		}
		const selectors = [
			'button[type="submit"]',
			'button[data-testid*="send" i]',
			'button[data-testid*="submit" i]',
			'button[aria-label*="send" i]',
			'button[aria-label*="отправ" i]',
			'button[title*="send" i]',
			'button[title*="отправ" i]'
		];
		for (const selector of selectors) {
			const list = [...document.querySelectorAll(selector)].filter(isVisible);
			if (list.length) return list[list.length - 1];
		}
		return null;
	}

	async function sendText(text) {
		const input = pickInput();
		if (!input) return false;
		input.focus();
		const tag = input.tagName.toLowerCase();
		if (tag === 'textarea' || tag === 'input') {
			const proto = tag === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
			const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
			if (setter) setter.call(input, text);
			else input.value = text;
			input.dispatchEvent(new Event('input', { bubbles: true }));
		} else {
			const range = document.createRange();
			range.selectNodeContents(input);
			const selection = window.getSelection();
			selection.removeAllRanges();
			selection.addRange(range);
			let inserted = false;
			try {
				inserted = document.execCommand('insertText', false, text);
			} catch {
				inserted = false;
			}
			if (!inserted) {
				input.textContent = text;
				input.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
			}
		}
		await sleep(180);
		const button = pickSend();
		if (button) {
			button.click();
			return true;
		}
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
		input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
		return true;
	}

	// ---------- чтение ответов ----------
	function hasCommandPayload(value) {
		const blocks = [];
		for (const match of value.matchAll(BLOCK_RE)) blocks.push(match[1].trim());
		for (const match of value.matchAll(INLINE_RE)) blocks.push(match[1].trim());
		return blocks.some((block) => block.startsWith('{') || block.startsWith('['));
	}

	function reportAssistant(text) {
		const value = String(text ?? '').trim();
		if (!value || !value.includes('syntx')) return;
		if (!hasCommandPayload(value)) return;
		const key = hash(value);
		if (seen.has(key)) return;
		seen.add(key);
		chrome.runtime.sendMessage({ type: 'content:assistant', url: location.href, text: value }).catch(() => {});
	}

	// Markdown-рендерер часто оставляет язык в классе language-syntx, а сами кавычки убирает
	function collectCode(node) {
		const text = node.textContent || '';
		if (!text.trim()) return;
		const cls = `${node.className || ''} ${node.parentElement?.className || ''}`;
		if (/syntx/i.test(cls)) {
			reportAssistant('```syntx\n' + text.trim() + '\n```');
			return;
		}
		if (text.includes('syntx')) reportAssistant(text);
	}

	function messageSelector() {
		return selectorFrom('message') || selectorFrom('assistant');
	}

	function scan() {
		if (!binding) return;
		const custom = messageSelector();
		if (custom) {
			for (const node of document.querySelectorAll(custom)) {
				for (const code of node.querySelectorAll('pre, code, [class*="syntx" i]')) collectCode(code);
				reportAssistant(node.textContent);
			}
		}
		for (const node of document.querySelectorAll('pre, code, [class*="syntx" i]')) collectCode(node);
		for (const node of document.querySelectorAll('[class*="message"], [data-message-author-role], article')) {
			const text = node.textContent || '';
			if (text.includes('syntx')) reportAssistant(text);
		}
	}

	function startObserver() {
		if (observer) return;
		observer = new MutationObserver(() => {
			clearTimeout(scanTimer);
			scanTimer = setTimeout(scan, 600);
		});
		observer.observe(document.body, { childList: true, subtree: true, characterData: true });
		scan();
	}

	function stopObserver() {
		if (observer) observer.disconnect();
		observer = null;
		clearTimeout(scanTimer);
	}

	// ---------- бейдж ----------
	function ensureBadge() {
		let badge = document.getElementById(BADGE_ID);
		if (!badge) {
			badge = document.createElement('div');
			badge.id = BADGE_ID;
			badge.style.cssText = [
				'position:fixed', 'right:12px', 'bottom:12px', 'z-index:2147482000',
				'padding:6px 10px', 'border-radius:999px', 'font:600 12px/1.2 system-ui, sans-serif',
				'background:#1f883d', 'color:#fff', 'box-shadow:0 4px 14px rgba(0,0,0,.25)',
				'pointer-events:none', 'opacity:.92'
			].join(';');
			document.body.appendChild(badge);
		}
		badge.textContent = `Syntx · ${project?.name ?? 'проект'}`;
	}

	function removeBadge() {
		document.getElementById(BADGE_ID)?.remove();
	}

	// ---------- плавающее окно расширения ----------
	// Единственное отображение: окно на странице. Тянется за шапку, размер меняется курсором
	// за любую грань или угол, у левого/правого края прилипает и растягивается на всю высоту.
	function panelSize(value) {
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		return {
			width: clampNum(value.width, MIN_PANEL_W, Math.max(MIN_PANEL_W, vw - 16)),
			height: clampNum(value.height, MIN_PANEL_H, Math.max(MIN_PANEL_H, vh - 16))
		};
	}

	function snapWidth(value) {
		const vw = window.innerWidth;
		const max = Math.max(MIN_PANEL_W, Math.min(900, Math.round(vw * 0.6)));
		return clampNum(value.width, MIN_PANEL_W, max);
	}

	function floatingPosition(value, size) {
		const vw = window.innerWidth;
		const vh = window.innerHeight;
		const maxX = Math.max(0, vw - size.width);
		const maxY = Math.max(0, vh - 48);
		return {
			x: value.x === null ? Math.max(0, vw - size.width - 24) : clampNum(value.x, 0, maxX),
			y: value.y === null ? Math.min(24, maxY) : clampNum(value.y, 0, maxY)
		};
	}

	function applyGeometry(wrap, value) {
		const handles = wrap.querySelectorAll('[data-syntx-resize]');
		if (value.snapped) {
			const inner = value.snapped === 'left' ? 'e' : 'w';
			wrap.style.left = value.snapped === 'left' ? '0px' : 'auto';
			wrap.style.right = value.snapped === 'left' ? 'auto' : '0px';
			wrap.style.top = '0px';
			wrap.style.width = `${snapWidth(value)}px`;
			wrap.style.height = '100vh';
			handles.forEach((handle) => {
				handle.style.display = handle.dataset.syntxResize === inner ? 'block' : 'none';
			});
		} else {
			const size = panelSize(value);
			const pos = floatingPosition(value, size);
			wrap.style.left = `${pos.x}px`;
			wrap.style.right = 'auto';
			wrap.style.top = `${pos.y}px`;
			wrap.style.width = `${size.width}px`;
			wrap.style.height = `${size.height}px`;
			handles.forEach((handle) => {
				handle.style.display = 'block';
			});
		}
		wrap.dataset.snapped = value.snapped ?? '';
		wrap.dataset.mode = value.mode ?? 'window';
		wrap.style.borderRadius = value.snapped ? '0px' : '12px';
	}

	const RESIZE_CURSOR = {
		n: 'ns-resize',
		s: 'ns-resize',
		e: 'ew-resize',
		w: 'ew-resize',
		nw: 'nwse-resize',
		se: 'nwse-resize',
		ne: 'nesw-resize',
		sw: 'nesw-resize'
	};

	function handleStyle(dir) {
		const parts = [];
		if (dir.includes('n')) parts.push('top:0');
		if (dir.includes('s')) parts.push('bottom:0');
		if (dir.includes('e')) parts.push('right:0');
		if (dir.includes('w')) parts.push('left:0');
		if (dir === 'n' || dir === 's') parts.push('left:14px', 'right:14px', 'height:6px');
		else if (dir === 'e' || dir === 'w') parts.push('top:14px', 'bottom:14px', 'width:6px');
		else parts.push('width:14px', 'height:14px');
		parts.push(`cursor:${RESIZE_CURSOR[dir]}`, 'background:transparent', 'touch-action:none');
		return parts.join(';');
	}

	let dragState = null;
	let preview = null;
	let saveTimer = null;

	function snapPreview() {
		if (!preview) {
			preview = document.createElement('div');
			preview.id = 'syntx-snap-preview';
			preview.style.cssText = [
				'position:fixed', 'z-index:2147482990', 'top:0', 'height:100vh', 'display:none',
				'box-sizing:border-box', 'pointer-events:none', 'border-radius:12px',
				'background:rgba(31,136,61,.12)', 'border:2px solid rgba(31,136,61,.65)'
			].join(';');
			document.documentElement.appendChild(preview);
		}
		return preview;
	}

	function showSnapPreview(side) {
		const el = snapPreview();
		if (!side) {
			el.style.display = 'none';
			return;
		}
		el.style.display = 'block';
		el.style.width = `${snapWidth(layout)}px`;
		el.style.left = side === 'left' ? '0px' : 'auto';
		el.style.right = side === 'right' ? '0px' : 'auto';
	}

	function beginPointerSession(target, event, onMove, onEnd) {
		event.preventDefault();
		event.stopPropagation();
		const pointerId = event.pointerId;
		const wrap = target.closest(`#${PANEL_ID}`);
		const iframe = wrap?.querySelector('iframe');
		try {
			target.setPointerCapture(pointerId);
		} catch {
			/* ignore */
		}
		if (iframe) iframe.style.pointerEvents = 'none';
		dragState = { pointerId };
		const cleanup = () => {
			try {
				target.releasePointerCapture(pointerId);
			} catch {
				/* ignore */
			}
			target.removeEventListener('pointermove', onMove);
			target.removeEventListener('pointerup', onEnd);
			target.removeEventListener('pointercancel', onEnd);
			if (iframe) iframe.style.pointerEvents = '';
			dragState = null;
		};
		target.addEventListener('pointermove', onMove);
		target.addEventListener('pointerup', onEnd);
		target.addEventListener('pointercancel', onEnd);
		return cleanup;
	}

	function persistLayout(patch) {
		// страница владеет только геометрией и режимом окна (mode/side/snapped/x/y/width/height).
		// Флаги «где живёт окно» (docked/panelOpen/surface) принадлежат фону и панели колонки —
		// иначе отложенная запись после перетаскивания воскрешала наплыв поверх колонки.
		const geometry = { ...patch };
		delete geometry.docked;
		delete geometry.panelOpen;
		layout = normalizeLayout({ ...layout, ...geometry });
		clearTimeout(saveTimer);
		saveTimer = setTimeout(() => writeLayout(geometry), 60);
	}

	async function writeLayout(patch) {
		try {
			const stored = await chrome.storage.local.get({ settings: {} });
			const next = { ...(stored.settings ?? {}) };
			const base = normalizeLayout(next.layout);
			// накладываем только переданные поля, флаги режима оставляем как в storage
			next.layout = normalizeLayout({ ...base, ...patch, docked: base.docked, panelOpen: base.panelOpen });
			await chrome.storage.local.set({ settings: next });
		} catch {
			/* ignore */
		}
	}

	/** Закрыть окно: убрать со страницы, вернуть макету полную ширину, запомнить «закрыто». */
	function closePanel() {
		clearTimeout(saveTimer);
		saveTimer = null;
		dragState = null;
		showSnapPreview(null);
		document.getElementById(PANEL_ID)?.remove();
		layout = normalizeLayout({ ...layout, panelOpen: false });
		// единственный случай, когда страница меняет флаг: пользователь сам закрыл окно крестиком
		chrome.storage.local
			.get({ settings: {} })
			.then((stored) => {
				const next = { ...(stored.settings ?? {}) };
				next.layout = normalizeLayout({ ...normalizeLayout(next.layout), panelOpen: false, page: '' });
				return chrome.storage.local.set({ settings: next });
			})
			.catch(() => {});
	}

	/**
	 * Вкладки режима: 'window' — свободно перемещаемое окно на странице,
	 * 'sidebar' — прилипшее к краю окно-наплыв (кнопка в шапке выносит его в колонку браузера).
	 */
	function setMode(mode) {
		const next = mode === 'sidebar' ? 'sidebar' : 'window';
		layout = normalizeLayout({ ...layout, mode: next, docked: false, panelOpen: true });
		syncPanel();
		const wrap = document.getElementById(PANEL_ID);
		if (wrap) applyGeometry(wrap, layout);
		persistLayout({ mode: layout.mode, side: layout.side, snapped: layout.snapped, docked: false });
	}

	function startDrag(wrap, target, event) {
		if (event.button !== 0 || dragState) return;
		const rect = wrap.getBoundingClientRect();
		const size = panelSize(layout);
		const state = {
			startX: event.clientX,
			startY: event.clientY,
			rect,
			width: size.width,
			height: size.height,
			// при отрыве от края окно «берётся» за ту точку, где был курсор
			offsetX: clampNum((event.clientX - rect.left) / Math.max(1, rect.width), 0.05, 0.95),
			offsetY: clampNum(event.clientY - rect.top, 0, DRAG_HEADER_H),
			snapped: layout.snapped,
			moved: false,
			side: null
		};
		const onMove = (moveEvent) => {
			if (moveEvent.pointerId !== event.pointerId) return;
			const dx = moveEvent.clientX - state.startX;
			const dy = moveEvent.clientY - state.startY;
			if (!state.moved) {
				if (Math.abs(dx) + Math.abs(dy) < 4) return;
				state.moved = true;
			}
			const vw = window.innerWidth;
			const vh = window.innerHeight;
			let x;
			let y;
			if (state.snapped) {
				x = moveEvent.clientX - state.offsetX * state.width;
				y = moveEvent.clientY - state.offsetY;
			} else {
				x = state.rect.left + dx;
				y = state.rect.top + dy;
			}
			x = clampNum(x, 0, Math.max(0, vw - state.width));
			y = clampNum(y, 0, Math.max(0, vh - 48));
			wrap.style.left = `${Math.round(x)}px`;
			wrap.style.right = 'auto';
			wrap.style.top = `${Math.round(y)}px`;
			wrap.style.width = `${state.width}px`;
			wrap.style.height = `${state.height}px`;
			wrap.style.borderRadius = '12px';
			wrap.dataset.snapped = '';
			state.side = moveEvent.clientX <= SNAP_ZONE ? 'left' : moveEvent.clientX >= vw - SNAP_ZONE ? 'right' : null;
			showSnapPreview(state.side);
		};
		const onEnd = (endEvent) => {
			if (endEvent.pointerId !== event.pointerId) return;
			cleanup();
			showSnapPreview(null);
			// примагнитили к краю — сайдбар-наплыв
			if (state.side) {
				const snap = { ...layout, mode: 'sidebar', side: state.side, snapped: state.side, docked: false };
				layout = normalizeLayout(snap);
				applyGeometry(wrap, layout);
				persistLayout({ mode: 'sidebar', side: state.side, snapped: state.side, docked: false });
				return;
			}
			if (!state.moved) {
				applyGeometry(wrap, layout);
				return;
			}
			// оторвали от края — снова свободное окно
			const x = Math.round(parseFloat(wrap.style.left) || 0);
			const y = Math.round(parseFloat(wrap.style.top) || 0);
			const floating = { ...layout, mode: 'window', x, y, width: state.width, height: state.height, snapped: null, docked: false };
			layout = normalizeLayout(floating);
			applyGeometry(wrap, layout);
			persistLayout({ mode: 'window', x, y, width: state.width, height: state.height, snapped: null, docked: false });
		};
		const cleanup = beginPointerSession(target, event, onMove, onEnd);
	}

	function startResize(wrap, target, event, dir) {
		if (event.button !== 0 || dragState) return;
		const rect = wrap.getBoundingClientRect();
		const state = {
			startX: event.clientX,
			startY: event.clientY,
			left: rect.left,
			top: rect.top,
			width: rect.width,
			height: rect.height,
			snapped: layout.snapped,
			changed: false
		};
		const onMove = (moveEvent) => {
			if (moveEvent.pointerId !== event.pointerId) return;
			const dx = moveEvent.clientX - state.startX;
			const dy = moveEvent.clientY - state.startY;
			const vw = window.innerWidth;
			const vh = window.innerHeight;
			if (state.snapped) {
				// у прилипшего окна тянется только внутренняя грань — меняется ширина
				if (dir !== (state.snapped === 'left' ? 'e' : 'w')) return;
				const maxW = Math.max(MIN_PANEL_W, Math.min(900, Math.round(vw * 0.6)));
				// у окна справа внутренняя грань — левая: тянем влево (dx < 0) — окно становится шире
				const delta = state.snapped === 'right' ? -dx : dx;
				const width = clampNum(state.width + delta, MIN_PANEL_W, maxW);
				wrap.style.width = `${Math.round(width)}px`;
				state.changed = true;
				return;
			}
			let left = state.left;
			let top = state.top;
			let width = state.width;
			let height = state.height;
			if (dir.includes('e')) width = clampNum(state.width + dx, MIN_PANEL_W, vw - state.left);
			if (dir.includes('w')) {
				width = clampNum(state.width - dx, MIN_PANEL_W, state.left + state.width);
				left = state.left + state.width - width;
			}
			if (dir.includes('s')) height = clampNum(state.height + dy, MIN_PANEL_H, vh - state.top);
			if (dir.includes('n')) {
				height = clampNum(state.height - dy, MIN_PANEL_H, state.top + state.height);
				top = state.top + state.height - height;
			}
			wrap.style.left = `${Math.round(left)}px`;
			wrap.style.top = `${Math.round(top)}px`;
			wrap.style.width = `${Math.round(width)}px`;
			wrap.style.height = `${Math.round(height)}px`;
			state.changed = true;
		};
		const onEnd = (endEvent) => {
			if (endEvent.pointerId !== event.pointerId) return;
			cleanup();
			if (!state.changed) return;
			const width = Math.round(parseFloat(wrap.style.width) || layout.width);
			const height = Math.round(parseFloat(wrap.style.height) || layout.height);
			if (state.snapped) {
				applyGeometry(wrap, { ...layout, width });
				persistLayout({ width });
				return;
			}
			const x = Math.round(parseFloat(wrap.style.left) || 0);
			const y = Math.round(parseFloat(wrap.style.top) || 0);
			applyGeometry(wrap, { ...layout, x, y, width, height });
			persistLayout({ x, y, width, height });
		};
		const cleanup = beginPointerSession(target, event, onMove, onEnd);
	}

	function createPanel() {
		const wrap = document.createElement('div');
		wrap.id = PANEL_ID;
		wrap.style.cssText = [
			'all:initial', 'position:fixed', 'z-index:2147483000', 'display:block',
			'background:#fff', 'overflow:hidden', 'border-radius:12px', 'box-sizing:border-box',
			'box-shadow:0 18px 60px rgba(0,0,0,.30), 0 0 0 1px rgba(0,0,0,.10)',
			'font-family:system-ui, sans-serif'
		].join(';');

		const iframe = document.createElement('iframe');
		iframe.src = chrome.runtime.getURL('src/app/index.html?embedded=1');
		iframe.title = 'Syntx AI Toolkit';
		iframe.style.cssText = 'display:block;width:100%;height:100%;border:0;background:#fff';

		// полоса перетаскивания поверх шапки iframe (кнопки справа остаются кликабельными)
		const drag = document.createElement('div');
		drag.dataset.syntxDrag = '1';
		drag.title = 'Перетащить окно';
		drag.style.cssText = [
			'position:absolute', 'top:0', 'left:0', `right:${DRAG_HEADER_RIGHT}px`, `height:${DRAG_HEADER_H}px`,
			'z-index:4', 'cursor:move', 'background:transparent', 'touch-action:none'
		].join(';');
		drag.addEventListener('pointerdown', (event) => startDrag(wrap, drag, event));

		wrap.append(iframe, drag);

		for (const dir of ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se']) {
			const handle = document.createElement('div');
			handle.dataset.syntxResize = dir;
			handle.style.cssText = `position:absolute;z-index:5;${handleStyle(dir)}`;
			handle.addEventListener('pointerdown', (event) => startResize(wrap, handle, event, dir));
			wrap.appendChild(handle);
		}

		applyGeometry(wrap, layout);
		document.documentElement.appendChild(wrap);
	}

	/** Окно живёт в боковой колонке браузера — на странице его быть не должно. */
	function inColumn() {
		return settings?.surface === 'column' || layout.docked;
	}

	function syncPanel() {
		const existing = document.getElementById(PANEL_ID);
		// окно открыто — но проект привязан к другой странице, здесь ему не место
		if (!layout.panelOpen || inColumn() || !panelAllowed) {
			existing?.remove();
			return;
		}
		if (existing) {
			if (!dragState) applyGeometry(existing, layout);
			return;
		}
		createPanel();
	}

	// ---------- пикер элемента ----------
	function cssEscape(value) {
		if (window.CSS?.escape) return CSS.escape(String(value));
		return String(value).replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
	}

	function buildSelector(el) {
		if (!(el instanceof Element)) return '';
		if (el.id && document.querySelectorAll(`#${cssEscape(el.id)}`).length === 1) return `#${cssEscape(el.id)}`;
		for (const attr of ['data-testid', 'data-test', 'data-id', 'name', 'aria-label', 'placeholder']) {
			const value = el.getAttribute(attr);
			if (!value || value.length > 80) continue;
			const sel = `${el.tagName.toLowerCase()}[${attr}="${String(value).replaceAll('"', '\\"')}"]`;
			try {
				if (document.querySelectorAll(sel).length === 1) return sel;
			} catch {
				/* некорректный селектор — идём дальше */
			}
		}
		let node = el;
		const path = [];
		while (node && node.nodeType === 1 && node !== document.body && node !== document.documentElement && path.length < 8) {
			if (node.id) {
				path.unshift(`#${cssEscape(node.id)}`);
				break;
			}
			let part = node.tagName.toLowerCase();
			const classes = [...node.classList]
				.filter((cls) => cls.length > 0 && cls.length < 40 && !/^(is-|has-|js-|ng-|css-|hover|focus|active|selected|open)/i.test(cls))
				.slice(0, 2);
			if (classes.length) part += `.${classes.map(cssEscape).join('.')}`;
			const parent = node.parentElement;
			if (parent) {
				let matches = [];
				try {
					matches = [...parent.children].filter((child) => child.matches(part));
				} catch {
					matches = [];
				}
				if (matches.length > 1) part += `:nth-child(${[...parent.children].indexOf(node) + 1})`;
			}
			path.unshift(part);
			const candidate = path.join(' > ');
			try {
				if (document.querySelectorAll(candidate).length === 1) return candidate;
			} catch {
				/* ignore */
			}
			node = parent;
		}
		return path.join(' > ');
	}

	function pickerOutline() {
		let outline = document.getElementById(PICKER_OUTLINE_ID);
		if (!outline) {
			outline = document.createElement('div');
			outline.id = PICKER_OUTLINE_ID;
			outline.style.cssText = [
				'position:fixed', 'pointer-events:none', 'z-index:2147483600', 'display:none',
				'border:2px solid #1f883d', 'background:rgba(31,136,61,.14)', 'border-radius:3px',
				'box-sizing:border-box', 'transition:all 40ms linear'
			].join(';');
			document.documentElement.appendChild(outline);
		}
		return outline;
	}

	function pickerTarget(event) {
		const el = event.target;
		if (!(el instanceof Element)) return null;
		if (el.closest(`#${PANEL_ID}, #${PICKER_OUTLINE_ID}`)) return null;
		return el;
	}

	function onPickerMove(event) {
		if (!picker) return;
		const el = pickerTarget(event);
		const outline = pickerOutline();
		if (!el) {
			outline.style.display = 'none';
			return;
		}
		const rect = el.getBoundingClientRect();
		outline.style.display = 'block';
		outline.style.left = `${rect.left}px`;
		outline.style.top = `${rect.top}px`;
		outline.style.width = `${rect.width}px`;
		outline.style.height = `${rect.height}px`;
		picker.hovered = el;
	}

	function onPickerClick(event) {
		if (!picker) return;
		const el = pickerTarget(event);
		if (!el) return;
		event.preventDefault();
		event.stopPropagation();
		const selector = buildSelector(el);
		const current = { ...picker };
		stopPicker();
		if (!selector) return;
		if (binding) binding.selectors = { ...(binding.selectors ?? {}), [current.field]: selector };
		chrome.runtime
			.sendMessage({
				type: 'picker:result',
				projectId: current.projectId,
				bindingId: current.bindingId,
				field: current.field,
				selector,
				url: location.href
			})
			.catch(() => {});
	}

	function onPickerKey(event) {
		if (event.key === 'Escape') {
			event.preventDefault();
			stopPicker();
		}
	}

	function startPicker(request) {
		stopPicker();
		picker = { ...request, hovered: null };
		document.addEventListener('mousemove', onPickerMove, true);
		document.addEventListener('click', onPickerClick, true);
		document.addEventListener('keydown', onPickerKey, true);
		document.documentElement.style.cursor = 'crosshair';
	}

	function stopPicker() {
		picker = null;
		document.removeEventListener('mousemove', onPickerMove, true);
		document.removeEventListener('click', onPickerClick, true);
		document.removeEventListener('keydown', onPickerKey, true);
		document.documentElement.style.cursor = '';
		const outline = document.getElementById(PICKER_OUTLINE_ID);
		if (outline) outline.style.display = 'none';
	}

	// ---------- контроль переписки ----------
	function historyScope() {
		const canvas = selectorFrom('canvas');
		if (canvas) {
			const scope = document.querySelector(canvas);
			if (scope) return scope;
		}
		return document;
	}

	function historyNodes() {
		const scope = historyScope();
		const collect = (selector) => {
			if (!selector) return [];
			try {
				return [...scope.querySelectorAll(selector)];
			} catch {
				return [];
			}
		};
		return {
			user: collect(selectorFrom('user')),
			assistant: collect(selectorFrom('assistant') || selectorFrom('message'))
		};
	}

	function historyCount() {
		const { user, assistant } = historyNodes();
		return { user: user.length, assistant: assistant.length, total: user.length + assistant.length };
	}

	function historyTrim(keep) {
		const { user, assistant } = historyNodes();
		const all = [...new Set([...user, ...assistant])];
		all.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
		const limit = Math.max(0, Number(keep) || 0);
		const remove = all.slice(0, Math.max(0, all.length - limit));
		for (const node of remove) node.remove();
		return { removed: remove.length, kept: all.length - remove.length };
	}

	// ---------- переключение модели на странице ----------
	function optionNodes(selector) {
		try {
			return [...document.querySelectorAll(selector)].filter(isVisible);
		} catch {
			return [];
		}
	}

	// ---------- применения промптов расширения на странице Syntx ----------
	function nativeValue(el, value) {
		const proto = el.tagName.toLowerCase() === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
		const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
		if (setter) setter.call(el, value);
		else el.value = value;
		el.dispatchEvent(new Event('input', { bubbles: true }));
		el.dispatchEvent(new Event('change', { bubbles: true }));
	}

	async function waitFor(fn, timeout = 2600) {
		const started = Date.now();
		while (Date.now() - started < timeout) {
			const result = fn();
			if (result) return result;
			await sleep(120);
		}
		return null;
	}

	function visibleBy(selector) {
		const el = document.querySelector(selector);
		return el && isVisible(el) ? el : null;
	}

	function switchOn(el) {
		const input = el?.querySelector('input');
		return input?.getAttribute('aria-checked') === 'true';
	}

	async function applyPrompt(message) {
		const text = String(message.text ?? '');
		if (!text.trim()) return { ok: false, error: 'Пустой текст промпта' };
		if (message.kind === 'start') {
			const input = pickInput();
			if (!input) return { ok: false, error: 'Поле ввода чата не найдено на странице' };
			input.focus();
			if (input.tagName === 'TEXTAREA' || input.tagName === 'INPUT') nativeValue(input, text);
			else {
				const range = document.createRange();
				range.selectNodeContents(input);
				const selection = window.getSelection();
				selection.removeAllRanges();
				selection.addRange(range);
				let inserted = false;
				try {
					inserted = document.execCommand('insertText', false, text);
				} catch {
					inserted = false;
				}
				if (!inserted) {
					input.textContent = text;
					input.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
				}
			}
			await sleep(150);
			if (message.send) {
				const button = pickSend();
				if (button) button.click();
			}
			return { ok: true };
		}
		// системный промпт: открыть настройки → карточку → включить тумблер → выставить «Общий/Для модели» → вписать текст
		const probe = () => visibleBy('[data-cy=system-prompt-text-input]');
		let field = probe();
		if (!field) {
			document.querySelector('.form-settings__gear')?.click();
			field = await waitFor(probe, 2400);
		}
		if (!field) {
			const card = document.querySelector('.settings-card--group-system-prompt');
			card?.querySelector('[data-cy=settings-card-header]')?.click();
			field = await waitFor(probe, 2400);
		}
		if (!field) return { ok: false, error: 'Поле системного промпта не найдено — откройте настройки Syntx' };
		const sw = document.querySelector('[data-cy=system-prompt-switch]');
		if (sw && !switchOn(sw)) {
			sw.click();
			await sleep(200);
		}
		const scope = document.querySelector('[data-cy=general-or-model-switch]');
		if (scope) {
			const wantModel = message.scope === 'model';
			if (switchOn(scope) !== wantModel) {
				scope.click();
				await sleep(200);
			}
		}
		const max = Number(field.getAttribute('maxlength') || 0);
		if (max && text.length > max) return { ok: false, error: `Промпт длиннее лимита поля: ${text.length} / ${max}` };
		nativeValue(field, text);
		await sleep(120);
		return { ok: true, scope: message.scope === 'model' ? 'model' : 'common' };
	}

	async function setModel(name) {
		const target = String(name ?? '').trim();
		const triggerSel = selectorFrom('model');
		if (!target) return { ok: false, error: 'Не указано имя модели' };
		if (!triggerSel) return { ok: false, error: 'Не задан селектор переключателя модели' };
		const el = document.querySelector(triggerSel);
		if (!el) return { ok: false, error: 'Переключатель модели не найден на странице' };
		if (el.tagName === 'SELECT') {
			const option = [...el.options].find(
				(item) => item.value.toLowerCase() === target.toLowerCase() || item.textContent.trim().toLowerCase().includes(target.toLowerCase())
			);
			if (!option) return { ok: false, error: 'Модель не найдена в списке страницы' };
			el.value = option.value;
			el.dispatchEvent(new Event('input', { bubbles: true }));
			el.dispatchEvent(new Event('change', { bubbles: true }));
			return { ok: true };
		}
		el.click();
		await sleep(280);
		const optionSel = selectorFrom('modelOption') || '[role="option"], [role="menuitem"], li, button';
		const options = optionNodes(optionSel).filter((item) => item !== el);
		let best = null;
		let bestScore = 0;
		for (const option of options) {
			const text = (option.textContent || '').trim().toLowerCase();
			if (!text) continue;
			const score = text === target.toLowerCase() ? 3 : text.startsWith(target.toLowerCase()) ? 2 : text.includes(target.toLowerCase()) ? 1 : 0;
			if (score > bestScore) {
				best = option;
				bestScore = score;
			}
		}
		if (!best) {
			document.body.click();
			return { ok: false, error: 'Модель не найдена в открытом списке' };
		}
		best.click();
		return { ok: true };
	}

	// ---------- связь с фоном ----------
	async function refreshBinding() {
		try {
			const res = await chrome.runtime.sendMessage({ type: 'content:hello', url: location.href, title: document.title });
			binding = res?.binding ?? null;
			project = res?.project ?? null;
			panelAllowed = res?.panel !== false;
		} catch {
			/* фон недоступен */
		}
	}

	function applyBindingState() {
		if (binding) {
			ensureBadge();
			startObserver();
		} else {
			stopObserver();
			removeBadge();
		}
		syncPanel();
	}

	async function hello() {
		// layout берём из storage: фон меняет режим (колонка браузера / наплыв) и шлёт content:refresh
		await loadSettings();
		await refreshBinding();
		applyBindingState();
	}

	async function loadSettings() {
		try {
			const stored = await chrome.storage.local.get({ settings: {} });
			settings = stored.settings ?? {};
		} catch {
			settings = {};
		}
		layout = normalizeLayout(settings?.layout);
	}

	chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
		if (message?.type === 'content:send') {
			sendText(message.text)
				.then((ok) => sendResponse({ ok }))
				.catch(() => sendResponse({ ok: false }));
			return true;
		}
		if (message?.type === 'content:ping') {
			sendResponse({ ok: true, url: location.href, title: document.title, bound: Boolean(binding) });
			return false;
		}
		if (message?.type === 'content:refresh') {
			hello().then(() => sendResponse({ ok: true }));
			return true;
		}
		if (message?.type === 'content:pick') {
			startPicker({ projectId: message.projectId, bindingId: message.bindingId, field: message.field });
			sendResponse({ ok: true });
			return false;
		}
		if (message?.type === 'content:pick-cancel') {
			stopPicker();
			sendResponse({ ok: true });
			return false;
		}
		if (message?.type === 'content:history') {
			try {
				if (message.op === 'trim') sendResponse({ ok: true, ...historyTrim(message.keep) });
				else sendResponse({ ok: true, ...historyCount() });
			} catch (error) {
				sendResponse({ ok: false, error: String(error?.message ?? error) });
			}
			return false;
		}
		if (message?.type === 'content:set-model') {
			setModel(message.name)
				.then((result) => sendResponse(result))
				.catch((error) => sendResponse({ ok: false, error: String(error?.message ?? error) }));
			return true;
		}
		if (message?.type === 'content:apply-prompt') {
			applyPrompt(message)
				.then((result) => sendResponse(result))
				.catch((error) => sendResponse({ ok: false, error: String(error?.message ?? error) }));
			return true;
		}
		if (message?.type === 'content:panel-close') {
			closePanel();
			sendResponse({ ok: true });
			return false;
		}
		return false;
	});

	chrome.storage.onChanged.addListener((changes, area) => {
		if (area !== 'local') return;
		if (changes.settings) {
			settings = changes.settings.newValue ?? {};
			// режим мог смениться из колонки браузера / кнопкой на иконке — применяем всегда
			layout = normalizeLayout(settings.layout);
			syncPanel();
		}
		// селекторы могли изменить в настройках — перечитываем привязку из фона
		if (changes.bindings) refreshBinding().then(applyBindingState);
	});

	// кнопки в шапке iframe: закрыть окно, встроить в страницу, размеры шапки для полосы перетаскивания
	window.addEventListener('message', (event) => {
		const data = event?.data;
		if (!data || data.source !== 'syntx-panel') return;
		const wrap = document.getElementById(PANEL_ID);
		const iframe = wrap?.querySelector('iframe');
		if (!iframe || event.source !== iframe.contentWindow) return;
		if (data.type === 'close') {
			closePanel();
			return;
		}
		if (data.type === 'set-mode') {
			setMode(data.mode);
			return;
		}
		if (data.type === 'metrics') {
			const drag = wrap.querySelector('[data-syntx-drag]');
			if (!drag) return;
			const right = Number(data.headerRight);
			const height = Number(data.headerHeight);
			if (Number.isFinite(right) && right > 0) drag.style.right = `${Math.round(right)}px`;
			if (Number.isFinite(height) && height > 0) drag.style.height = `${Math.round(height)}px`;
		}
	});

	// при смене размера окна держим окно внутри вьюпорта
	window.addEventListener('resize', () => {
		if (dragState) return;
		const wrap = document.getElementById(PANEL_ID);
		if (wrap) applyGeometry(wrap, layout);
	});

	// SPA-переходы: перепроверяем привязку при смене адреса
	setInterval(() => {
		if (location.href !== lastHref) {
			lastHref = location.href;
			seen.clear();
			hello();
		}
		reconcileLayout();
	}, 1500);

	/**
	 * Самокоррекция: режим окна в storage — истина.
	 * Если окно уехало в колонку браузера (docked), на странице его не должно быть
	 * (страховка на случай потерянного сообщения content:refresh или зависшего драга).
	 */
	async function reconcileLayout() {
		try {
			const stored = await chrome.storage.local.get({ settings: {} });
			const nextSettings = stored?.settings ?? {};
			const next = normalizeLayout(nextSettings.layout);
			const sameSurface = (nextSettings.surface ?? null) === (settings?.surface ?? null);
			if (
				sameSurface &&
				next.panelOpen === layout.panelOpen &&
				next.docked === layout.docked &&
				next.snapped === layout.snapped &&
				next.mode === layout.mode
			)
				return;
			settings = nextSettings;
			layout = next;
			syncPanel();
		} catch {
			/* ignore */
		}
	}

	loadSettings().then(hello);
})();

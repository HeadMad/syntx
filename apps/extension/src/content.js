/**
 * Content script: живёт на странице чата.
 * — сообщает фону о новых ответах нейросети;
 * — вводит задачи в поле ввода и отправляет их;
 * — пикер элемента (подсветка аутлайном, клик → CSS-селектор);
 * — контроль переписки (подсчёт и удаление лишних сообщений из DOM);
 * — переключение модели на странице (best-effort по селекторам);
 * — встраиваемая боковая панель расширения (iframe) с регулировкой ширины.
 * Ничего не делает, пока страница не привязана к проекту.
 */
(() => {
	if (window.top !== window) return;

	const BLOCK_RE = /```(?:syntx|syntx-commands?)\s*([\s\S]*?)```/gi;
	const INLINE_RE = /\[\[\s*syntx\s*:\s*([\s\S]*?)\]\]/gi;
	const BADGE_ID = 'syntx-agent-badge';
	const PANEL_ID = 'syntx-agent-panel';
	const PICKER_OUTLINE_ID = 'syntx-picker-outline';
	const DEFAULT_LAYOUT = { mode: 'popup', side: 'right', width: 380, panelOpen: true };

	let binding = null;
	let project = null;
	let settings = null;
	let observer = null;
	let scanTimer = null;
	let lastHref = location.href;
	let picker = null;
	const seen = new Set();

	function normalizeLayout(raw) {
		const layout = raw && typeof raw === 'object' ? raw : {};
		return {
			mode: ['popup', 'side', 'embedded'].includes(layout.mode) ? layout.mode : 'popup',
			side: layout.side === 'left' ? 'left' : 'right',
			width: Math.min(900, Math.max(300, Number(layout.width) || DEFAULT_LAYOUT.width)),
			panelOpen: layout.panelOpen !== false
		};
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

	// ---------- встраиваемая панель ----------
	function applyPanelGeometry(wrap, layout) {
		wrap.style.width = `${layout.width}px`;
		wrap.style.left = layout.side === 'left' ? '0' : 'auto';
		wrap.style.right = layout.side === 'right' ? '0' : 'auto';
		wrap.style.borderLeft = layout.side === 'right' ? '1px solid rgba(31,35,40,.18)' : 'none';
		wrap.style.borderRight = layout.side === 'left' ? '1px solid rgba(31,35,40,.18)' : 'none';
		const handle = wrap.querySelector('[data-syntx-handle]');
		if (handle) {
			handle.style.left = layout.side === 'right' ? '0' : 'auto';
			handle.style.right = layout.side === 'left' ? '0' : 'auto';
		}
		wrap.dataset.side = layout.side;
	}

	async function savePanelWidth(width) {
		try {
			const stored = await chrome.storage.local.get({ settings: {} });
			const next = { ...(stored.settings ?? {}) };
			next.layout = { ...normalizeLayout(next.layout), width };
			await chrome.storage.local.set({ settings: next });
		} catch {
			/* ignore */
		}
	}

	function createPanel(layout) {
		const wrap = document.createElement('div');
		wrap.id = PANEL_ID;
		wrap.style.cssText = [
			'all:initial', 'position:fixed', 'top:0', 'bottom:0', 'z-index:2147483000',
			'background:#fff', 'box-shadow:0 0 24px rgba(0,0,0,.22)', 'overflow:hidden',
			'font-family:system-ui, sans-serif', 'display:block'
		].join(';');
		applyPanelGeometry(wrap, layout);

		const iframe = document.createElement('iframe');
		iframe.src = chrome.runtime.getURL('src/app/index.html?embedded=1');
		iframe.title = 'Syntx AI Toolkit';
		iframe.style.cssText = 'display:block;width:100%;height:100%;border:0;background:#fff';

		const handle = document.createElement('div');
		handle.dataset.syntxHandle = '1';
		handle.style.cssText = [
			'position:absolute', 'top:0', 'bottom:0', 'width:6px', 'cursor:col-resize',
			'background:transparent', 'z-index:2'
		].join(';');
		handle.addEventListener('pointerdown', (event) => {
			event.preventDefault();
			const startX = event.clientX;
			const startWidth = wrap.getBoundingClientRect().width;
			const side = wrap.dataset.side === 'left' ? 'left' : 'right';
			const onMove = (moveEvent) => {
				const delta = moveEvent.clientX - startX;
				const next = Math.round(Math.min(900, Math.max(300, startWidth + (side === 'left' ? delta : -delta))));
				wrap.style.width = `${next}px`;
			};
			const onUp = () => {
				window.removeEventListener('pointermove', onMove, true);
				window.removeEventListener('pointerup', onUp, true);
				savePanelWidth(Math.round(wrap.getBoundingClientRect().width));
			};
			window.addEventListener('pointermove', onMove, true);
			window.addEventListener('pointerup', onUp, true);
		});

		wrap.append(iframe, handle);
		document.documentElement.appendChild(wrap);
	}

	function syncPanel() {
		const layout = normalizeLayout(settings?.layout);
		const want = Boolean(binding) && layout.mode === 'embedded' && layout.panelOpen;
		const existing = document.getElementById(PANEL_ID);
		if (!want) {
			existing?.remove();
			return;
		}
		if (existing) {
			applyPanelGeometry(existing, layout);
			return;
		}
		createPanel(layout);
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
		if (message?.type === 'content:panel-close') {
			chrome.storage.local.get({ settings: {} }).then((stored) => {
				const next = { ...(stored.settings ?? {}) };
				next.layout = { ...normalizeLayout(next.layout), panelOpen: false };
				chrome.storage.local.set({ settings: next });
			});
			sendResponse({ ok: true });
			return false;
		}
		return false;
	});

	chrome.storage.onChanged.addListener((changes, area) => {
		if (area !== 'local') return;
		if (changes.settings) {
			settings = changes.settings.newValue ?? {};
			syncPanel();
		}
		// селекторы могли изменить в настройках — перечитываем привязку из фона
		if (changes.bindings) refreshBinding().then(applyBindingState);
	});

	// SPA-переходы: перепроверяем привязку при смене адреса
	setInterval(() => {
		if (location.href !== lastHref) {
			lastHref = location.href;
			seen.clear();
			hello();
		}
	}, 1500);

	loadSettings().then(hello);
})();

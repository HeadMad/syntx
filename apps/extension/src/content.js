/**
 * Content script: живёт на странице чата.
 * Сообщает фону о новых ответах нейросети, принимает задачи и вводит их в поле ввода.
 * Ничего не делает, пока страница не привязана к проекту.
 */
(() => {
	if (window.top !== window) return;

	const BLOCK_RE = /```(?:syntx|syntx-commands?)\s*([\s\S]*?)```/gi;
	const INLINE_RE = /\[\[\s*syntx\s*:\s*([\s\S]*?)\]\]/gi;
	const BADGE_ID = 'syntx-agent-badge';

	let binding = null;
	let project = null;
	let observer = null;
	let scanTimer = null;
	let lastHref = location.href;
	const seen = new Set();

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

	function pickInput() {
		const custom = binding?.selectors?.input?.trim();
		if (custom) {
			const el = document.querySelector(custom);
			if (el) return el;
		}
		const candidates = [...document.querySelectorAll('textarea, [contenteditable="true"], [contenteditable=""], [role="textbox"]')].filter(isVisible);
		return candidates[candidates.length - 1] ?? null;
	}

	function pickSend() {
		const custom = binding?.selectors?.send?.trim();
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

	function sleep(ms) {
		return new Promise((resolve) => setTimeout(resolve, ms));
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

	// В ответе должен быть непустой блок syntx с JSON-командой — текст задачи пользователя не считается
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

	function scan() {
		if (!binding) return;
		const custom = binding?.selectors?.message?.trim();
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

	function ensureBadge() {
		let badge = document.getElementById(BADGE_ID);
		if (!badge) {
			badge = document.createElement('div');
			badge.id = BADGE_ID;
			badge.style.cssText = [
				'position:fixed', 'right:12px', 'bottom:12px', 'z-index:2147483000',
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

	async function hello() {
		try {
			const res = await chrome.runtime.sendMessage({ type: 'content:hello', url: location.href, title: document.title });
			binding = res?.binding ?? null;
			project = res?.project ?? null;
			if (binding) {
				ensureBadge();
				startObserver();
			} else {
				stopObserver();
				removeBadge();
			}
		} catch {
			/* фон недоступен */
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
		return false;
	});

	// SPA-переходы: перепроверяем привязку при смене адреса
	setInterval(() => {
		if (location.href !== lastHref) {
			lastHref = location.href;
			seen.clear();
			hello();
		}
	}, 1500);

	hello();
})();

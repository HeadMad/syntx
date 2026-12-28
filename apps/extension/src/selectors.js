/**
 * Стандартный набор селекторов Syntx (снят с разметки `syntx.ai/ru/tool`, см. `docs/SELECTORS.md` §2.2–2.3).
 * Применяется к каждому проекту по умолчанию; в настройках любого проекта поле можно переписать —
 * пустое поле означает «взять стандартное значение».
 */
export const DEFAULT_SELECTORS = {
	input: 'textarea[data-cy=chat-input-prompt]',
	send: 'button.send-actions__send[data-cy=chat-input-send-btn]',
	message: '',
	canvas: '.chat-content__wrapper',
	user: '.chat-message[data-is-bot="false"]',
	assistant: '.chat-message[data-is-bot="true"]',
	model: '[data-cy=model-select-value]',
	modelOption: 'button.model-select__item'
};

export const SELECTOR_KEYS = Object.keys(DEFAULT_SELECTORS);

/** Копия стандартного набора — чтобы новый биндинг сразу создавался заполненным. */
export const defaultSelectors = () => ({ ...DEFAULT_SELECTORS });

/** Набор биндинга с подставленными стандартными значениями вместо пустых полей. */
export function withSelectorDefaults(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const out = {};
	for (const key of SELECTOR_KEYS) {
		const value = String(source[key] ?? '').trim();
		out[key] = value || DEFAULT_SELECTORS[key];
	}
	return out;
}

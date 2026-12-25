const THEME_KEY = 'syntx-toolkit.theme.v1';

/** Стор темы: light/dark с запоминанием в localStorage. */
class ThemeStore {
	theme = $state('light');
	ready = $state(false);

	/** Инициализирует тему: сохранённая → системная. */
	init() {
		if (this.ready) return;
		let saved = null;
		try {
			saved = localStorage.getItem(THEME_KEY);
		} catch {
			saved = null;
		}
		if (saved !== 'dark' && saved !== 'light') {
			const prefersDark =
				typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches;
			saved = prefersDark ? 'dark' : 'light';
		}
		this.theme = saved;
		this.#apply();
		this.ready = true;
	}

	/** Переключает тему и сохраняет выбор. */
	toggle() {
		this.theme = this.theme === 'dark' ? 'light' : 'dark';
		this.#apply();
		try {
			localStorage.setItem(THEME_KEY, this.theme);
		} catch {
			/* noop */
		}
	}

	#apply() {
		if (typeof document !== 'undefined') document.documentElement.dataset.theme = this.theme;
	}
}

export const themeStore = new ThemeStore();
export default themeStore;

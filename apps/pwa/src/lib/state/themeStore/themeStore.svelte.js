const THEME_KEY = 'syntx-toolkit.theme.v1';

class ThemeStore {
	theme = $state('light');
	ready = $state(false);

	init() {
		if (this.ready) return;
		let saved = 'light';
		try {
			saved = localStorage.getItem(THEME_KEY);
			if (saved !== 'dark' && saved !== 'light') {
				saved = typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
			}
		} catch {
			saved = 'light';
		}
		this.theme = saved;
		this.#apply();
		this.ready = true;
	}

	toggle() {
		this.theme = this.theme === 'dark' ? 'light' : 'dark';
		this.#apply();
		try {
			localStorage.setItem(THEME_KEY, this.theme);
		} catch {}
	}

	#apply() {
		try {
			if (typeof document !== 'undefined') {
				document.documentElement.dataset.theme = this.theme;
				const meta = document.querySelector('meta[name="theme-color"]');
				if (meta) meta.setAttribute('content', this.theme === 'dark' ? '#0d1117' : '#f6f8fa');
			}
		} catch {}
	}
}

export const themeStore = new ThemeStore();
export default themeStore;

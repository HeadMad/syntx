const THEME_KEY = 'syntx-toolkit.theme.v1';

class ThemeStore {
	theme = $state('light');
	ready = $state(false);

	init() {
		if (this.ready) return;
		let saved = 'light';
		try {
			saved = localStorage.getItem(THEME_KEY) || 'light';
		} catch {
			saved = 'light';
		}
		this.theme = saved;
		try {
			if (typeof document !== 'undefined') document.documentElement.dataset.theme = this.theme;
		} catch {}
		this.ready = true;
	}

	toggle() {
		this.theme = this.theme === 'dark' ? 'light' : 'dark';
		try {
			if (typeof document !== 'undefined') document.documentElement.dataset.theme = this.theme;
			localStorage.setItem(THEME_KEY, this.theme);
		} catch {}
	}
}

export const themeStore = new ThemeStore();
export default themeStore;

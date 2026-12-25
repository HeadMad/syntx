<script>
	import { themeStore } from '$lib/state/themeStore/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';

	const dark = $derived(themeStore.theme === 'dark');
</script>

<UiButton
	variant="icon-plain"
	title={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
	onclick={() => themeStore.toggle()}
>
	<UiIcon name={dark ? 'light_mode' : 'dark_mode'} size={20} />
</UiButton>

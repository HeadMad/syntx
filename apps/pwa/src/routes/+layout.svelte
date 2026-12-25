<script>
	import { onMount } from 'svelte';
	import '../app.css';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import { customConfigsStore } from '$lib/state/customConfigsStore/index.js';
	import { themeStore } from '$lib/state/themeStore/index.js';

	let { children } = $props();

	// Безопасная инициализация сразу и при mount
	try {
		themeStore.init();
	} catch {}

	onMount(() => {
		try { projectsStore.init(); } catch (e) { console.error(e); }
		try { customConfigsStore.init(); } catch (e) { console.error(e); }
		try { themeStore.init(); } catch (e) { console.error(e); }
	});
</script>

{@render children()}

{#if projectsStore.notice}
	<div class="toast" role="status">{projectsStore.notice}</div>
{/if}

<style>
	.toast {
		position: fixed;
		left: 50%;
		bottom: 24px;
		transform: translateX(-50%);
		background: var(--c-text);
		color: var(--c-bg);
		padding: 10px 16px;
		border-radius: var(--r-md);
		font-size: var(--fs-sm);
		box-shadow: 0 6px 24px rgb(0 0 0 / 0.2);
		z-index: 50;
		max-width: calc(100vw - 32px);
	}
</style>

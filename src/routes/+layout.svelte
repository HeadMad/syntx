<script>
	import { onMount } from 'svelte';
	import '../app.css';

	let { children } = $props();

	onMount(() => {
		if ('serviceWorker' in navigator && import.meta.env.PROD) {
			navigator.serviceWorker.register('/sw.js').catch(() => {
				/* офлайн-режим недоступен — приложение всё равно работает */
			});
		}
	});
</script>

{@render children()}

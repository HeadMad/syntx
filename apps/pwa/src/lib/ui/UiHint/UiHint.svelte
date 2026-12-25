<script>
	import { onMount } from 'svelte';
	import UiIcon from '$lib/ui/UiIcon/index.js';

	let { text = '', size = 16, label = 'Подсказка' } = $props();

	let open = $state(false);
	let root = $state(null);

	function close() {
		open = false;
	}

	function toggle(event) {
		event.stopPropagation();
		open = !open;
	}

	function onDocPointer(event) {
		if (open && root && !root.contains(event.target)) close();
	}

	function onKey(event) {
		if (event.key === 'Escape') close();
	}

	function onFocusOut(event) {
		if (open && root && !root.contains(event.relatedTarget)) close();
	}

	onMount(() => {
		document.addEventListener('pointerdown', onDocPointer, true);
		document.addEventListener('keydown', onKey);
		window.addEventListener('blur', close);
		return () => {
			document.removeEventListener('pointerdown', onDocPointer, true);
			document.removeEventListener('keydown', onKey);
			window.removeEventListener('blur', close);
		};
	});
</script>

<span class="hint-root" bind:this={root} onfocusout={onFocusOut}>
	<button type="button" class="hint-btn" aria-label={label} aria-expanded={open} onclick={toggle}>
		<UiIcon name="help" {size} />
	</button>
	{#if open}
		<div class="hint-pop" role="tooltip" tabindex="-1">{text}</div>
	{/if}
</span>

<style>
	.hint-root {
		position: relative;
		display: inline-flex;
		align-items: center;
		vertical-align: middle;
	}

	.hint-btn {
		border: none;
		background: transparent;
		color: var(--c-muted);
		cursor: pointer;
		padding: 2px;
		border-radius: var(--r-sm);
		display: inline-grid;
		place-items: center;
		line-height: 0;
	}

	.hint-btn:hover,
	.hint-btn[aria-expanded='true'] {
		color: var(--c-accent);
	}

	.hint-pop {
		position: absolute;
		top: calc(100% + 6px);
		left: 0;
		z-index: 40;
		width: max-content;
		min-width: 220px;
		max-width: 320px;
		padding: var(--sp-3);
		background: var(--c-surface);
		color: var(--c-text);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		box-shadow: var(--shadow-lg);
		font-size: var(--fs-xs);
		font-weight: 400;
		line-height: 1.45;
		white-space: normal;
		text-align: left;
	}
</style>

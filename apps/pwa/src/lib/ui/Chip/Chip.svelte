<script>
	let { label = '', active = false, title = '', onclick = null } = $props();
</script>

<button type="button" class={active ? 'chip active' : 'chip'} aria-pressed={active} {title} {onclick}>{label}</button>

<style>
	.chip {
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		color: var(--c-text);
		border-radius: 999px;
		padding: var(--sp-1) var(--sp-3);
		font-size: var(--fs-sm);
		cursor: pointer;
		transition: border-color var(--dur-fast), background var(--dur-fast);
	}

	.chip:hover {
		border-color: var(--c-accent);
	}

	.chip.active {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
	}
</style>

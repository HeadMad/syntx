<script>
	let { variant = 'ghost', onclick = undefined, children } = $props();
</script>

<button type="button" class="btn {variant}" {onclick}>{@render children?.()}</button>

<style>
	.btn {
		cursor: pointer;
		border-radius: var(--r-sm);
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		padding: var(--sp-2) var(--sp-4);
		font-weight: 600;
		transition:
			background var(--dur-fast),
			border-color var(--dur-fast);
	}

	.btn:hover {
		border-color: var(--c-accent);
	}

	.btn.primary {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
	}

	.btn.primary:hover {
		background: var(--c-accent-hover);
		border-color: var(--c-accent-hover);
	}
</style>

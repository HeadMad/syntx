<script>
	let { variant = 'default', type = 'button', disabled = false, title = '', onclick = null, children } = $props();
</script>

<button {type} class="btn {variant}" {disabled} {title} {onclick}>{@render children()}</button>

<style>
	.btn {
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		cursor: pointer;
		font-size: var(--fs-sm);
		line-height: 1.2;
		transition: border-color var(--dur-fast), background var(--dur-fast);
	}

	.btn:hover:not(:disabled) {
		border-color: var(--c-accent);
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn.primary {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
		font-weight: 600;
	}

	.btn.primary:hover:not(:disabled) {
		background: var(--c-accent-hover);
	}

	.btn.ghost {
		background: transparent;
	}

	.btn.danger {
		color: var(--c-over-text);
	}
</style>

<script>
	let { variant = 'default', type = 'button', disabled = false, title = '', onclick = null, children } = $props();
</script>

<button {type} class="btn {variant}" {disabled} {title} {onclick}>{@render children()}</button>

<style>
	.btn {
		border: 1px solid var(--c-border);
		background: var(--c-surface);
		border-radius: var(--r-sm);
		padding: 5px 12px;
		cursor: pointer;
		font-size: var(--fs-sm);
		font-weight: 500;
		line-height: 20px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		transition: background var(--dur-fast), border-color var(--dur-fast), box-shadow var(--dur-fast);
		box-shadow: var(--shadow-sm);
	}

	.btn:hover:not(:disabled) {
		background: var(--c-surface-2);
		border-color: var(--c-muted);
	}

	.btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.btn.primary {
		background: var(--c-ok-text);
		border-color: rgba(27, 31, 35, 0.15);
		color: var(--c-accent-text);
		font-weight: 600;
		box-shadow: var(--shadow-sm);
	}

	.btn.primary:hover:not(:disabled) {
		background: #2ea043;
	}

	.btn.ghost {
		background: transparent;
		border: none;
		box-shadow: none;
		padding: 4px 8px;
		color: var(--c-muted);
	}

	.btn.ghost:hover:not(:disabled) {
		background: var(--c-surface-2);
		color: var(--c-text);
		border: none;
	}

	.btn.icon-plain {
		background: transparent;
		border: none;
		box-shadow: none;
		padding: 6px;
		border-radius: var(--r-sm);
		color: var(--c-muted);
	}

	.btn.icon-plain:hover:not(:disabled) {
		background: var(--c-surface-2);
		color: var(--c-text);
	}

	.btn.danger {
		background: transparent;
		border: 1px solid var(--c-border);
		color: var(--c-over-text);
	}

	.btn.danger:hover:not(:disabled) {
		background: var(--c-warn-bg);
		border-color: var(--c-over-text);
	}
</style>

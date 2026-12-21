<script>
	let { tabs = [], value = '', onchange = undefined } = $props();
</script>

<div class="tabs" role="tablist">
	{#each tabs as tab (tab.id)}
		<button
			type="button"
			role="tab"
			class="tab {tab.id === value ? 'active' : ''}"
			aria-selected={tab.id === value}
			onclick={() => onchange?.(tab.id)}
		>
			{tab.label}
		</button>
	{/each}
</div>

<style>
	.tabs {
		display: inline-flex;
		gap: var(--sp-1);
		padding: var(--sp-1);
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
	}

	.tab {
		cursor: pointer;
		border: none;
		background: transparent;
		color: var(--c-muted);
		padding: var(--sp-2) var(--sp-4);
		border-radius: var(--r-sm);
		font-weight: 600;
		transition:
			background var(--dur-fast),
			color var(--dur-fast);
	}

	.tab:hover {
		color: var(--c-text);
	}

	.tab.active {
		background: var(--c-surface);
		color: var(--c-text);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.08);
	}
</style>

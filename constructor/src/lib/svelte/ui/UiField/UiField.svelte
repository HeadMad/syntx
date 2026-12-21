<script>
	let { id = '', label = '', hint = '', children } = $props();
</script>

<label class="field" for={id}>
	<span class="label">{label}</span>
	{@render children?.()}
	{#if hint}
		<span class="hint">{hint}</span>
	{/if}
</label>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		margin-bottom: var(--sp-3);
	}

	.field:last-child {
		margin-bottom: 0;
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.hint {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}
</style>

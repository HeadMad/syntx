<script>
	let { value = $bindable('simple'), onchange = null } = $props();

	const modes = [
		{ id: 'simple', label: 'Простой' },
		{ id: 'pro', label: 'Профи' }
	];

	function pick(id) {
		value = id;
		onchange?.(id);
	}
</script>

<div class="toggle" role="group" aria-label="Режим интерфейса">
	{#each modes as mode (mode.id)}
		<button
			type="button"
			class={value === mode.id ? 'seg active' : 'seg'}
			aria-pressed={value === mode.id}
			onclick={() => pick(mode.id)}
		>
			{mode.label}
		</button>
	{/each}
</div>

<style>
	.toggle {
		display: inline-flex;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: 999px;
		padding: 2px;
		gap: 2px;
	}

	.seg {
		border: none;
		background: transparent;
		border-radius: 999px;
		padding: var(--sp-1) var(--sp-3);
		font-size: var(--fs-sm);
		cursor: pointer;
	}

	.seg.active {
		background: var(--c-accent);
		color: var(--c-accent-text);
		font-weight: 600;
	}
</style>

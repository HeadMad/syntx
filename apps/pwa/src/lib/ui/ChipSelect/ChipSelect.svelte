<script>
	import Chip from '$lib/ui/Chip/index.js';
	import UiHint from '$lib/ui/UiHint/index.js';
	let { label = '', hint = '', options = [], value = $bindable([]), onchange = null } = $props();

	function toggle(id) {
		value = value.includes(id) ? value.filter((item) => item !== id) : [...value, id];
		onchange?.(value);
	}
</script>

<div class="field">
	{#if label || hint}
		<span class="label-row">
			{#if label}<span class="label">{label}</span>{/if}
			{#if hint}<UiHint text={hint} />{/if}
		</span>
	{/if}
	<div class="chips">
		{#each options as option (option.id)}
			<Chip
				label={option.label}
				title={option.title ?? ''}
				active={value.includes(option.id)}
				onclick={() => toggle(option.id)}
			/>
		{/each}
	</div>
</div>

<style>
	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.label-row {
		display: inline-flex;
		align-items: center;
		gap: 4px;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
	}
</style>

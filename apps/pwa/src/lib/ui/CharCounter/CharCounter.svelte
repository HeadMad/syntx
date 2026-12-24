<script>
	let { count = 0, limit = 4000, warnAt = 3400, hint = '' } = $props();

	const status = $derived(count > limit ? 'over' : count >= warnAt ? 'warn' : 'ok');
	const label = $derived(`${count} / ${Number(limit).toLocaleString('ru-RU')}`);
	const percent = $derived(Math.min(100, Math.round((count / limit) * 100)));
</script>

<div class="counter {status}">
	<div class="row">
		<span class="value">{label} симв.</span>
		<span class="status">{status === 'over' ? 'перебор' : status === 'warn' ? 'почти лимит' : 'ок'}</span>
	</div>
	<div class="bar" aria-hidden="true"><span class="fill" style="width: {percent}%"></span></div>
	{#if hint}<p class="hint">{hint}</p>{/if}
</div>

<style>
	.counter {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		font-size: var(--fs-xs);
	}

	.row {
		display: flex;
		justify-content: space-between;
		gap: var(--sp-2);
	}

	.value {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.ok .value,
	.ok .status {
		color: var(--c-ok-text);
	}

	.warn .value,
	.warn .status {
		color: var(--c-warn-text);
	}

	.over .value,
	.over .status {
		color: var(--c-over-text);
	}

	.bar {
		height: 4px;
		border-radius: 999px;
		background: var(--c-surface-2);
		overflow: hidden;
	}

	.fill {
		display: block;
		height: 100%;
		background: currentColor;
		transition: width var(--dur-fast);
	}

	.ok .fill {
		background: var(--c-ok-text);
	}

	.warn .fill {
		background: var(--c-warn-border);
	}

	.over .fill {
		background: var(--c-over-text);
	}

	.hint {
		margin: 0;
		color: var(--c-over-text);
	}
</style>

<script>
	import UiIcon from '$lib/ui/UiIcon/index.js';
	let { value = $bindable('simple'), onchange = null } = $props();

	const modes = [
		{ id: 'simple', label: 'Простой', hint: 'Базовые поля, минимум шагов за 10 секунд' },
		{ id: 'pro', label: 'Профи', hint: 'Все пакеты правил, гибкий стек и расширенные настройки' }
	];

	function pick(id) {
		value = id;
		onchange?.(id);
	}
</script>

<div class="toggle-wrap">
	<div class="toggle" role="group" aria-label="Режим интерфейса">
		{#each modes as mode (mode.id)}
			<button
				type="button"
				class={value === mode.id ? 'seg active' : 'seg'}
				aria-pressed={value === mode.id}
				title={mode.hint}
				onclick={() => pick(mode.id)}
			>
				{#if mode.id === 'simple'}
					<UiIcon name="bolt" size={16} />
				{:else}
					<UiIcon name="tune" size={16} />
				{/if}
				<span>{mode.label}</span>
			</button>
		{/each}
	</div>
	<div class="tooltip" title={value === 'simple' ? modes[0].hint : modes[1].hint}>
		<UiIcon name="help" size={16} />
		<span class="tip-text">{value === 'simple' ? 'Режим: Простой (для быстрого старта)' : 'Режим: Профи (полный контроль)'}</span>
	</div>
</div>

<style>
	.toggle-wrap {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	.toggle {
		display: inline-flex;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: 999px;
		padding: 3px;
		gap: 3px;
	}

	.seg {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		border: none;
		background: transparent;
		color: var(--c-muted);
		border-radius: 999px;
		padding: 5px 12px;
		font-size: var(--fs-sm);
		cursor: pointer;
		transition: color var(--dur-fast), background var(--dur-fast);
	}

	.seg:hover {
		color: var(--c-text);
	}

	.seg.active {
		background: var(--c-accent);
		color: var(--c-accent-text);
		font-weight: 600;
		box-shadow: var(--shadow-sm);
	}

	.tooltip {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--c-muted);
		font-size: var(--fs-xs);
		cursor: help;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: 4px 8px;
	}

	.tip-text {
		white-space: nowrap;
	}

	@media (max-width: 720px) {
		.tip-text {
			display: none;
		}
	}
</style>

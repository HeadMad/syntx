<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let { state } = $props();
</script>

<UiCard>
	<div class="head">
		<h2>{state.tab === 'start' ? 'Стартовый промпт' : 'Системный промпт'}</h2>
		<span class="stats">
			{state.currentPrompt.length} симв. · {state.currentPrompt.split('\n').length} строк
		</span>
	</div>

	{#if state.missing.length}
		<p class="warn">Не заполнено: {state.missing.join(', ')}</p>
	{/if}

	<pre class="out">{state.currentPrompt}</pre>

	<div class="actions">
		<UiButton variant="primary" onclick={() => state.copyPrompt()}>
			{state.copied ? 'Скопировано ✓' : 'Скопировать промпт'}
		</UiButton>
		<UiButton onclick={() => state.downloadPrompt()}>Скачать .md</UiButton>
	</div>
</UiCard>

<style>
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--sp-3);
		margin-bottom: var(--sp-3);
	}

	h2 {
		margin: 0;
		font-size: var(--fs-lg);
	}

	.stats {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.warn {
		margin: 0 0 var(--sp-3);
		background: var(--c-warn-bg);
		border: 1px solid var(--c-warn-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		font-size: var(--fs-xs);
	}

	.out {
		margin: 0 0 var(--sp-3);
		background: var(--c-code-bg);
		color: var(--c-code-text);
		border-radius: var(--r-sm);
		padding: var(--sp-4);
		font-family: var(--font-mono);
		font-size: var(--fs-xs);
		line-height: 1.55;
		overflow: auto;
		max-height: 62vh;
		white-space: pre-wrap;
		word-break: break-word;
	}

	.actions {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}
</style>

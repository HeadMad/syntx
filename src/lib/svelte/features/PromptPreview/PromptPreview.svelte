<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let {
		title = 'Готовый промпт',
		text = '',
		missing = [],
		oncopy = null,
		ondownload = null
	} = $props();

	let copied = $state(false);
	let timer = null;

	async function copy() {
		await oncopy?.(text);
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1800);
	}
</script>

<UiCard>
	<div class="head">
		<h2>{title}</h2>
		<span class="stats">{text.length} симв. · {text.split('\n').length} строк</span>
	</div>

	{#if missing.length}
		<p class="warn">Не заполнено: {missing.join(', ')}</p>
	{/if}

	<pre class="out">{text}</pre>

	<div class="actions">
		<UiButton variant="primary" onclick={copy}>
			{copied ? 'Скопировано ✓' : 'Скопировать промпт'}
		</UiButton>
		{#if ondownload}
			<UiButton onclick={() => ondownload(text)}>Скачать .md</UiButton>
		{/if}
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

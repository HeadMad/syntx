<script>
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiHint from '$lib/ui/UiHint/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';

	let { title = 'Готовый промпт', hint = '', text = '', copyLabel = 'Скопировать', children } = $props();

	let copied = $state(false);
	let timer = null;

	async function copy() {
		await copyText(text);
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), 1800);
	}
</script>

<UiCard {title}>
	{#if hint}
		<div class="hint-row"><UiHint text={hint} /></div>
	{/if}
	{#if children}
		<div class="extra">{@render children()}</div>
	{/if}
	<pre class="out">{text}</pre>
	<div class="actions">
		<UiButton variant="primary" onclick={copy}>{copied ? 'Скопировано ✓' : copyLabel}</UiButton>
		<span class="stats">{text.length} симв. · {text.split('\n').length} строк</span>
	</div>
</UiCard>

<style>
	.hint-row {
		display: flex;
		justify-content: flex-end;
		margin: 0 0 var(--sp-2);
	}

	.extra {
		margin-bottom: var(--sp-3);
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
		max-height: 56vh;
		white-space: pre-wrap;
		word-break: break-word;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}

	.stats {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		font-variant-numeric: tabular-nums;
	}
</style>

<script>
	import UiHint from '$lib/ui/UiHint/index.js';
	let { title = '', subtitle = '', hint = '', tone = 'default', children } = $props();
</script>

<section class="card {tone}">
	{#if title || subtitle}
		<header class="head">
			{#if title}
				<div class="head-row">
					<h2>{title}</h2>
					{#if hint}<UiHint text={hint} />{/if}
				</div>
			{/if}
			{#if subtitle}<p>{subtitle}</p>{/if}
		</header>
	{/if}
	{@render children()}
</section>

<style>
	.card {
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
	}

	.card.accent {
		border-color: var(--c-accent);
	}

	.card.warn {
		background: var(--c-warn-bg);
		border-color: var(--c-warn-border);
		color: var(--c-warn-text);
	}

	.head {
		margin-bottom: var(--sp-3);
	}

	.head-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	h2 {
		margin: 0;
		font-size: var(--fs-lg);
	}

	.head p {
		margin: var(--sp-1) 0 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}
</style>

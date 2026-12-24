<script>
	let { title = '', subtitle = '', tone = 'default', children } = $props();
</script>

<section class="card {tone}">
	{#if title || subtitle}
		<header class="head">
			{#if title}<h2>{title}</h2>{/if}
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

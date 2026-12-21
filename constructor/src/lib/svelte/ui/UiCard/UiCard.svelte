<script>
	let { title = '', children } = $props();
</script>

<section class="card">
	{#if title}
		<h2>{title}</h2>
	{/if}
	{@render children?.()}
</section>

<style>
	.card {
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
	}

	h2 {
		margin: 0 0 var(--sp-3);
		font-size: var(--fs-lg);
	}
</style>

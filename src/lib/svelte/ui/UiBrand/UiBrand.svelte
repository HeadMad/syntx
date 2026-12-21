<script>
	let {
		title = 'Syntx Start Prompt',
		subtitle = 'Проекты · стартовые и системные промпты · навыки'
	} = $props();
</script>

<header class="brand">
	<span class="logo" aria-hidden="true">SP</span>
	<div class="text">
		<h1>{title}</h1>
		{#if subtitle}<p class="sub">{subtitle}</p>{/if}
	</div>
</header>

<style>
	.brand {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		margin-bottom: var(--sp-5);
	}

	.logo {
		width: 40px;
		height: 40px;
		border-radius: var(--r-md);
		background: var(--c-accent);
		color: var(--c-accent-text);
		display: grid;
		place-items: center;
		font-weight: 700;
		flex: none;
	}

	h1 {
		margin: 0;
		font-size: var(--fs-xl);
		line-height: 1.2;
	}

	.sub {
		margin: 0;
		color: var(--c-muted);
		font-size: var(--fs-sm);
	}
</style>

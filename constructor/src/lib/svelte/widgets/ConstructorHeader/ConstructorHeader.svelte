<script>
	let { children } = $props();
</script>

<header class="top">
	<div class="brand">
		<span class="logo" aria-hidden="true">SW</span>
		<div>
			<h1>Syntx Workflow</h1>
			<p class="sub">Конструктор стартового промпта для ИИ-агента</p>
		</div>
	</div>
	<nav class="links">
		<a
			class="gh"
			href="https://github.com/HeadMad/syntx-workflow"
			target="_blank"
			rel="noreferrer">Шаблон на GitHub ↗</a
		>
	</nav>
	{@render children?.()}
</header>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-4);
		flex-wrap: wrap;
		margin-bottom: var(--sp-5);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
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

	.gh {
		font-size: var(--fs-sm);
		text-decoration: none;
		border: 1px solid var(--c-border);
		padding: var(--sp-2) var(--sp-3);
		border-radius: var(--r-sm);
		background: var(--c-surface);
	}
</style>

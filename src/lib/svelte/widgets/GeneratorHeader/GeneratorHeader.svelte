<script>
	import UiTabs from '$lib/svelte/ui/UiTabs/index.js';

	let { state, tabs = [] } = $props();
</script>

<header class="top">
	<div class="brand">
		<span class="logo" aria-hidden="true">SP</span>
		<div>
			<h1>Syntx Start Prompt</h1>
			<p class="sub">Стартовый промпт для агента · системный промпт для модели</p>
		</div>
	</div>

	<UiTabs {tabs} value={state.tab} onchange={(id) => state.switchTab(id)} />

	<nav class="links">
		<a href="https://github.com/HeadMad/syntx-start-prompt" target="_blank" rel="noreferrer">GitHub ↗</a>
	</nav>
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

	.links a {
		font-size: var(--fs-sm);
		text-decoration: none;
		border: 1px solid var(--c-border);
		padding: var(--sp-2) var(--sp-3);
		border-radius: var(--r-sm);
		background: var(--c-surface);
	}
</style>

<script>
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let {
		backLabel = 'Назад',
		title = $bindable(''),
		badge = '',
		saving = false,
		onback = null,
		ontitle = null
	} = $props();
</script>

<header class="top">
	<UiButton onclick={() => onback?.()}>← {backLabel}</UiButton>
	<input
		class="title"
		aria-label="Название"
		bind:value={title}
		onchange={() => ontitle?.(title)}
	/>
	{#if badge}<span class="badge">{badge}</span>{/if}
	<span class="status">{saving ? 'Сохранение…' : 'Сохранено ✓'}</span>
</header>

<style>
	.top {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
		margin-bottom: var(--sp-4);
	}

	.title {
		flex: 1;
		min-width: 180px;
		font-size: var(--fs-xl);
		font-weight: 700;
		background: transparent;
		border: 1px solid transparent;
		border-radius: var(--r-sm);
		padding: var(--sp-1) var(--sp-2);
		outline: none;
	}

	.title:hover,
	.title:focus {
		border-color: var(--c-border);
		background: var(--c-surface);
	}

	.badge {
		font-size: 11px;
		padding: 2px 8px;
		border-radius: 999px;
		border: 1px solid var(--c-accent);
		color: var(--c-accent);
		white-space: nowrap;
	}

	.status {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		white-space: nowrap;
	}
</style>

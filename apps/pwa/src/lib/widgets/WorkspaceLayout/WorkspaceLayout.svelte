<script>
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import ModeToggle from '$lib/ui/ModeToggle/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import ReauthBox from '$lib/features/ReauthBox/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';

	let { title = 'Syntx AI Toolkit', subtitle = 'Мастер проектов и генератор промптов', showReauth = false, children } = $props();

	let shareOpen = $state(false);
	let includePat = $state(false);

	const active = $derived(projectsStore.active);

	async function copyShare() {
		if (!active) return;
		const url = projectsStore.shareLink(active.id, includePat);
		await copyText(url);
		projectsStore.flash(includePat ? 'Ссылка с PAT скопирована — не публикуй её' : 'Ссылка на проект скопирована');
	}
</script>

<header class="top">
	<div class="brand">
		<span class="logo" aria-hidden="true">S</span>
		<div>
			<h1>{title}</h1>
			{#if subtitle}<p>{subtitle}</p>{/if}
		</div>
	</div>
	<div class="controls">
		<ModeToggle value={projectsStore.mode} onchange={(mode) => projectsStore.setMode(mode)} />
		{#if active}
			<a class="link" href={`${base}/`}>← Проекты</a>
			<span class="project">{active.name}</span>
			<UiButton onclick={() => (shareOpen = !shareOpen)}>Поделиться ссылкой</UiButton>
		{/if}
	</div>
</header>

{#if shareOpen && active}
	<section class="share">
		<label class="check">
			<input type="checkbox" bind:checked={includePat} />
			<span>Включить PAT в ссылку (небезопасно: ссылка = доступ к репо)</span>
		</label>
		<div class="row">
			<UiButton variant="primary" onclick={copyShare}>Скопировать ссылку</UiButton>
			<UiButton onclick={() => (shareOpen = false)}>Закрыть</UiButton>
		</div>
		<p class="hint">
			Ссылка кодирует настройки проекта в <code>#cfg=…</code> и открывает его на другом устройстве без сервера.
			PAT по умолчанию вырезан.
		</p>
	</section>
{/if}

<main class="content">
	{@render children()}
</main>

{#if showReauth}
	<div class="reauth">
		<ReauthBox />
	</div>
{/if}

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		flex-wrap: wrap;
		padding: var(--sp-4) var(--sp-5);
		border-bottom: 1px solid var(--c-border);
		background: var(--c-surface);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}

	.logo {
		width: 38px;
		height: 38px;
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

	.brand p {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.controls {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}

	.link {
		font-size: var(--fs-sm);
		text-decoration: none;
	}

	.project {
		font-size: var(--fs-sm);
		font-weight: 600;
		max-width: 220px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.share {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		padding: var(--sp-3) var(--sp-5);
		border-bottom: 1px solid var(--c-border);
		background: var(--c-surface-2);
	}

	.check {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
		font-size: var(--fs-sm);
		cursor: pointer;
	}

	.row {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.hint {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.content {
		max-width: 1560px;
		margin: 0 auto;
		padding: var(--sp-5);
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
	}

	.reauth {
		max-width: 1560px;
		margin: 0 auto;
		padding: 0 var(--sp-5) var(--sp-5);
	}

	@media (max-width: 720px) {
		.top,
		.content,
		.reauth {
			padding-left: var(--sp-3);
			padding-right: var(--sp-3);
		}
	}
</style>

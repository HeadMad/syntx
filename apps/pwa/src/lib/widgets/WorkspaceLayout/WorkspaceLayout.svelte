<script>
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import ModeToggle from '$lib/ui/ModeToggle/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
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
		projectsStore.flash(includePat ? 'Ссылка с PAT скопирована — не публикуйте её публично' : 'Ссылка на проект скопирована в буфер');
		shareOpen = false;
	}
</script>

<header class="top">
	<div class="brand">
		<div class="logo">
			<UiIcon name="terminal" size={22} />
		</div>
		<div>
			<h1>{title}</h1>
			{#if subtitle}<p>{subtitle}</p>{/if}
		</div>
	</div>
	<div class="controls">
		<ModeToggle value={projectsStore.mode} onchange={(mode) => projectsStore.setMode(mode)} />
		{#if active}
			<a class="link-back" href={`${base}/`}>
				<UiIcon name="arrow_back" size={16} /> К проектам
			</a>
			<div class="active-badge">
				<UiIcon name="folder" size={16} />
				<span>{active.name}</span>
			</div>
			<UiButton onclick={() => (shareOpen = !shareOpen)}>
				<UiIcon name="share" size={16} /> Поделиться
			</UiButton>
		{/if}
	</div>
</header>

{#if shareOpen && active}
	<section class="share-banner">
		<div class="share-content">
			<div class="share-title">
				<UiIcon name="link" size={18} />
				<strong>Поделиться проектом по ссылке</strong>
			</div>
			<label class="check">
				<input type="checkbox" bind:checked={includePat} />
				<span>Включить GitHub PAT в ссылку (внимание: ссылка будет содержать ваш секретный токен)</span>
			</label>
			<div class="row">
				<UiButton variant="primary" onclick={copyShare}>
					<UiIcon name="content_copy" size={16} /> Скопировать ссылку #cfg=...
				</UiButton>
				<UiButton onclick={() => (shareOpen = false)}>Закрыть</UiButton>
			</div>
		</div>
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
		padding: var(--sp-3) var(--sp-5);
		border-bottom: 1px solid var(--c-border);
		background: var(--c-surface);
		box-shadow: var(--shadow-sm);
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
		flex: none;
		box-shadow: var(--shadow-sm);
	}

	h1 {
		margin: 0;
		font-size: var(--fs-lg);
		line-height: 1.2;
		letter-spacing: -0.01em;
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

	.link-back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: var(--fs-sm);
		text-decoration: none;
		color: var(--c-muted);
		padding: var(--sp-1) var(--sp-2);
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
	}

	.link-back:hover {
		color: var(--c-text);
	}

	.active-badge {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		font-size: var(--fs-sm);
		font-weight: 600;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-1) var(--sp-3);
		max-width: 240px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.share-banner {
		background: var(--c-surface-2);
		border-bottom: 1px solid var(--c-border);
		padding: var(--sp-4) var(--sp-5);
	}

	.share-content {
		max-width: 720px;
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.share-title {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		color: var(--c-text);
	}

	.check {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
		font-size: var(--fs-sm);
		cursor: pointer;
		color: var(--c-muted);
	}

	.row {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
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

	@media (max-width: 760px) {
		.top,
		.content,
		.reauth,
		.share-banner {
			padding-left: var(--sp-3);
			padding-right: var(--sp-3);
		}
	}
</style>

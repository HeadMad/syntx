<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import ReauthBox from '$lib/features/ReauthBox/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';

	let {
		projectPage = false,
		onedit = null,
		showReauth = false,
		actions = null,
		children
	} = $props();

	let menuOpen = $state(false);
	let shareOpen = $state(false);
	let includePat = $state(false);
	let menuRoot = $state(null);

	const active = $derived(projectsStore.active);

	function closeMenu() {
		menuOpen = false;
	}

	function toggleMenu(event) {
		event.stopPropagation();
		menuOpen = !menuOpen;
	}

	function onDocPointer(event) {
		if (menuOpen && menuRoot && !menuRoot.contains(event.target)) closeMenu();
	}

	function onKey(event) {
		if (event.key === 'Escape') {
			closeMenu();
			shareOpen = false;
		}
	}

	function onFocusOut(event) {
		if (menuOpen && menuRoot && !menuRoot.contains(event.relatedTarget)) closeMenu();
	}

	onMount(() => {
		document.addEventListener('pointerdown', onDocPointer, true);
		document.addEventListener('keydown', onKey);
		window.addEventListener('blur', closeMenu);
		return () => {
			document.removeEventListener('pointerdown', onDocPointer, true);
			document.removeEventListener('keydown', onKey);
			window.removeEventListener('blur', closeMenu);
		};
	});

	function openShare() {
		closeMenu();
		shareOpen = true;
	}

	function editProject() {
		closeMenu();
		onedit?.();
	}

	function removeProject() {
		closeMenu();
		if (!active) return;
		if (confirm(`Удалить проект «${active.name}»?`)) {
			projectsStore.remove(active.id);
			goto(`${base}/`);
		}
	}

	async function copyShare() {
		if (!active) return;
		const url = projectsStore.shareLink(active.id, includePat);
		await copyText(url);
		projectsStore.flash(
			includePat
				? 'Ссылка с PAT скопирована — не публикуйте её публично'
				: 'Ссылка на проект скопирована в буфер'
		);
		shareOpen = false;
	}
</script>

<header class="top">
	<a class="brand" href={`${base}/`} aria-label="СИНТЕКС — к проектам">
		<span class="logo">
			<UiIcon name="terminal" size={22} />
		</span>
		<span class="brand-text">
			<span class="brand-name">СИНТЕКС</span>
			<span class="brand-tag">ai toolkit</span>
			{#if projectPage && active}
				<span class="brand-project">{active.name}</span>
			{/if}
		</span>
	</a>

	<div class="controls">
		{#if actions}{@render actions()}{/if}

		{#if projectPage && active}
			<div class="menu-wrap" bind:this={menuRoot} onfocusout={onFocusOut}>
				<UiButton variant="ghost" title="Действия" onclick={toggleMenu}>
					<UiIcon name="more_vert" size={20} />
				</UiButton>
				{#if menuOpen}
					<div class="popover">
						<button type="button" class="pop-item" onclick={openShare}>
							<UiIcon name="share" size={16} /> Поделиться ссылкой
						</button>
						<button type="button" class="pop-item" onclick={editProject}>
							<UiIcon name="edit" size={16} /> Редактировать
						</button>
						<button type="button" class="pop-item danger" onclick={removeProject}>
							<UiIcon name="delete" size={16} /> Удалить
						</button>
					</div>
				{/if}
			</div>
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
		text-decoration: none;
		color: inherit;
		min-width: 0;
	}

	.logo {
		width: 38px;
		height: 38px;
		border-radius: var(--r-md);
		background: var(--c-accent);
		color: var(--c-accent-text);
		display: grid;
		place-items: center;
		flex: none;
		box-shadow: var(--shadow-sm);
	}

	.brand-text {
		display: flex;
		flex-direction: column;
		line-height: 1.05;
		min-width: 0;
	}

	.brand-name {
		font-size: 18px;
		font-weight: 800;
		letter-spacing: 0.14em;
		color: var(--c-text);
	}

	.brand-tag {
		font-size: 11px;
		font-weight: 500;
		letter-spacing: 0.08em;
		color: var(--c-muted);
		margin-top: 2px;
	}

	.brand-project {
		margin-top: 4px;
		font-size: var(--fs-xs);
		color: var(--c-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 240px;
	}

	.controls {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}

	.menu-wrap {
		position: relative;
	}

	.popover {
		position: absolute;
		right: 0;
		top: calc(100% + 4px);
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		box-shadow: var(--shadow-lg);
		padding: 4px;
		display: flex;
		flex-direction: column;
		min-width: 200px;
		z-index: 30;
	}

	.pop-item {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		border: none;
		background: transparent;
		padding: var(--sp-2) var(--sp-3);
		text-align: left;
		font-size: var(--fs-sm);
		border-radius: var(--r-sm);
		cursor: pointer;
		color: var(--c-text);
		width: 100%;
	}

	.pop-item:hover {
		background: var(--c-surface-2);
		color: var(--c-accent);
	}

	.pop-item.danger {
		color: var(--c-over-text);
	}

	.pop-item.danger:hover {
		background: var(--c-warn-bg);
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

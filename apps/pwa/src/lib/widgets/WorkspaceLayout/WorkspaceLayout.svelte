<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import ThemeToggle from '$lib/ui/ThemeToggle/index.js';
	import UiMenu from '$lib/ui/UiMenu/index.js';
	import ReauthBox from '$lib/features/ReauthBox/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';

	let {
		projectPage = false,
		onedit = null,
		showReauth = false,
		actions = null,
		wizard = false,
		step = 0,
		stepTitles = [],
		onstep = null,
		onback = null,
		ondelete = null,
		children
	} = $props();

	let shareOpen = $state(false);
	let includePat = $state(false);

	const active = $derived(projectsStore.active);

	function openShare() {
		shareOpen = true;
	}

	function removeProject() {
		if (!active) return;
		if (confirm(`Удалить проект «${active.name}»?`)) {
			projectsStore.remove(active.id);
			goto(`${base}/`);
		}
	}

	function projectMenuItems() {
		return [
			{ id: 'share', label: 'Поделиться ссылкой', icon: 'share', onclick: openShare },
			{ id: 'edit', label: 'Редактировать', icon: 'edit', onclick: () => onedit?.() },
			{ id: 'del', label: 'Удалить', icon: 'delete', danger: true, onclick: removeProject }
		];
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
	{#if wizard}
		<div class="wizard-head">
			<UiButton
				variant="icon-plain"
				title="Закрыть проект"
				onclick={() => {
					if (confirm('Закрыть редактор проекта? Все несохранённые изменения будут потеряны.')) {
						onback?.();
					}
				}}
			>
				<UiIcon name="close" size={20} />
			</UiButton>
			<div class="wizard-titles">
				<span class="wizard-title">{stepTitles[step] ?? ''}</span>
				<span class="wizard-tag">Шаг {step + 1} из {stepTitles.length}</span>
			</div>
		</div>
		<div class="controls">
			<ThemeToggle />
		</div>
	{:else}
		<a class="brand" href={`${base}/`} aria-label="SYNTAX — к проектам">
			<span class="logo">
				<UiIcon name="terminal" size={22} />
			</span>
			<span class="brand-text">
				<span class="brand-name">SYNTAX</span>
				<span class="brand-tag">ai toolkit</span>
				{#if projectPage && active}
					<span class="brand-project">{active.name}</span>
				{/if}
			</span>
		</a>

		<div class="controls">
			{#if actions}{@render actions()}{/if}
			{#if projectPage && active}
				<UiMenu items={projectMenuItems()} title="Действия" />
			{/if}
		</div>
	{/if}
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
		flex-wrap: nowrap;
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

	.wizard-head {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		min-width: 0;
		flex: 1 1 auto;
	}

	.wizard-titles {
		display: flex;
		flex-direction: column;
		min-width: 0;
		line-height: 1.2;
	}

	.wizard-title {
		font-size: var(--fs-lg);
		font-weight: 600;
		color: var(--c-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.wizard-tag {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		white-space: nowrap;
	}

	.controls {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex-wrap: nowrap;
		flex: none;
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

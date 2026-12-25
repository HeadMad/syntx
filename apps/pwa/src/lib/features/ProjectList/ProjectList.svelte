<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import { onMount } from 'svelte';
	import { copyText } from '$lib/js/clipboard/index.js';
	import { projectSummary, archetypeById, archetypeIcon } from '$lib/js/protocolAdapter/index.js';

	let { projects = [] } = $props();
	let menuOpenId = $state(null);

	const fmt = (ts) =>
		new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

	function open(id) {
		projectsStore.select(id);
		goto(`${base}/project/?id=${id}`);
	}

	async function share(project, event) {
		event.stopPropagation();
		menuOpenId = null;
		const url = projectsStore.shareLink(project.id, false);
		if (!url) return;
		await copyText(url);
		projectsStore.flash('Ссылка на проект скопирована в буфер');
	}

	function duplicate(project, event) {
		event.stopPropagation();
		menuOpenId = null;
		projectsStore.duplicate(project.id);
	}

	function remove(project, event) {
		event.stopPropagation();
		menuOpenId = null;
		if (confirm(`Удалить проект «${project.name}»?`)) projectsStore.remove(project.id);
	}

	function toggleMenu(id, event) {
		event.stopPropagation();
		menuOpenId = menuOpenId === id ? null : id;
	}

	let menuRoot = $state(null);

	function closeMenu() {
		menuOpenId = null;
	}

	function onDocPointer(event) {
		if (menuOpenId && menuRoot && !menuRoot.contains(event.target)) closeMenu();
	}

	function onKey(event) {
		if (event.key === 'Escape') closeMenu();
	}

	function onFocusOut(event) {
		if (menuOpenId && menuRoot && !menuRoot.contains(event.relatedTarget)) closeMenu();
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
</script>

<div class="projects-container" bind:this={menuRoot} onfocusout={onFocusOut}>
	{#each projects as project (project.id)}
		{@const archetype = archetypeById(project.modules?.[0]?.archetypeId)}
		<div class="project-card" role="button" tabindex="0" onclick={() => open(project.id)} onkeydown={(e) => e.key === 'Enter' && open(project.id)}>
			<div class="icon-wrap">
				<UiIcon name={archetypeIcon(project.modules?.[0]?.archetypeId)} size={24} />
			</div>
			<div class="info">
				<span class="name">{project.name}</span>
				<span class="meta">{projectSummary(project)} · Изменён {fmt(project.updatedAt)}</span>
			</div>
			<div class="actions">
				<UiButton variant="primary" onclick={(e) => { e.stopPropagation(); open(project.id); }}>
					Открыть
				</UiButton>
				<div class="menu-wrap" onclick={(e) => e.stopPropagation()}>
					<UiButton variant="ghost" title="Действия" onclick={(e) => toggleMenu(project.id, e)}>
						<UiIcon name="more_vert" size={20} />
					</UiButton>
					{#if menuOpenId === project.id}
						<div class="popover">
							<button type="button" class="pop-item" onclick={(e) => share(project, e)}>
								<UiIcon name="share" size={16} /> Поделиться ссылкой
							</button>
							<button type="button" class="pop-item" onclick={(e) => duplicate(project, e)}>
								<UiIcon name="content_copy" size={16} /> Дублировать
							</button>
							<button type="button" class="pop-item danger" onclick={(e) => remove(project, e)}>
								<UiIcon name="delete" size={16} /> Удалить
							</button>
						</div>
					{/if}
				</div>
			</div>
		</div>
	{:else}
		<div class="empty">
			<UiIcon name="folder_open" size={40} />
			<p>Проектов пока нет. Соберите первый проект с помощью мастера ниже.</p>
		</div>
	{/each}
</div>

<style>
	.projects-container {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.project-card {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-3) var(--sp-4);
		cursor: pointer;
		transition: border-color var(--dur-fast), transform var(--dur-fast), box-shadow var(--dur-fast);
		box-shadow: var(--shadow-sm);
	}

	.project-card:hover {
		border-color: var(--c-accent);
		box-shadow: var(--shadow-md);
	}

	.icon-wrap {
		width: 44px;
		height: 44px;
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
		color: var(--c-accent);
		display: grid;
		place-items: center;
		flex: none;
	}

	.info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.name {
		font-weight: 600;
		font-size: var(--fs-md);
		color: var(--c-text);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.meta {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex: none;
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
		min-width: 190px;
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

	.empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--sp-2);
		padding: var(--sp-6);
		text-align: center;
		color: var(--c-muted);
		border: 2px dashed var(--c-border);
		border-radius: var(--r-lg);
		background: var(--c-surface-2);
	}

	.empty p {
		margin: 0;
		max-width: 320px;
		font-size: var(--fs-sm);
	}
</style>

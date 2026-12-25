<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import UiMenu from '$lib/ui/UiMenu/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';
	import { projectSummary, archetypeIcon } from '$lib/js/protocolAdapter/index.js';

	let { projects = [], showEmpty = true, onadd = null } = $props();

	const fmt = (ts) =>
		new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

	function open(id) {
		projectsStore.select(id);
		goto(`${base}/project/?id=${id}`);
	}

	async function share(project) {
		const url = projectsStore.shareLink(project.id, false);
		if (!url) return;
		await copyText(url);
		projectsStore.flash('Ссылка на проект скопирована в буфер');
	}

	function duplicate(project) {
		projectsStore.duplicate(project.id);
	}

	function exportJson(project) {
		projectsStore.exportFile(project.id);
	}

	function remove(project) {
		if (confirm(`Удалить проект «${project.name}»?`)) projectsStore.remove(project.id);
	}

	function menuItems(project) {
		return [
			{ id: 'share', label: 'Поделиться ссылкой', icon: 'share', onclick: () => share(project) },
			{ id: 'copy', label: 'Дублировать', icon: 'content_copy', onclick: () => duplicate(project) },
			{ id: 'export', label: 'Экспортировать JSON', icon: 'download', onclick: () => exportJson(project) },
			{ id: 'del', label: 'Удалить', icon: 'delete', danger: true, onclick: () => remove(project) }
		];
	}
</script>

<div class="projects-container">
	{#each projects as project (project.id)}
		<div class="project-card" role="button" tabindex="0" onclick={() => open(project.id)} onkeydown={(e) => e.key === 'Enter' && open(project.id)}>
			<div class="icon-wrap">
				<UiIcon name={archetypeIcon(project.modules?.[0]?.archetypeId)} size={24} />
			</div>
			<div class="info">
				<span class="name">{project.name}</span>
				<span class="meta">{projectSummary(project)} · Изменён {fmt(project.updatedAt)}</span>
			</div>
			<div class="actions" onclick={(e) => e.stopPropagation()}>
				<UiMenu items={menuItems(project)} title="Действия" />
			</div>
		</div>
	{/each}

	{#if !projects.length && showEmpty}
		<div class="empty">
			<UiIcon name="folder_open" size={40} />
			<p>Проектов пока нет. Соберите первый проект с помощью мастера.</p>
			{#if onadd}
				<UiButton variant="primary" onclick={onadd}>
					<UiIcon name="add" size={18} /> Добавить проект
				</UiButton>
			{/if}
		</div>
	{/if}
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

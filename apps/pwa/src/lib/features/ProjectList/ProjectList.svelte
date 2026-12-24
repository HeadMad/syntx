<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import { copyText } from '$lib/js/clipboard/index.js';
	import { projectSummary } from '$lib/js/protocolAdapter/index.js';

	let { projects = [] } = $props();

	const fmt = (ts) =>
		new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

	function open(id) {
		goto(`${base}/project/?id=${id}`);
	}

	async function share(project) {
		const url = projectsStore.shareLink(project.id, false);
		if (!url) return;
		await copyText(url);
		projectsStore.flash('Ссылка на проект скопирована');
	}

	function remove(project) {
		if (confirm(`Удалить проект «${project.name}»?`)) projectsStore.remove(project.id);
	}
</script>

<UiCard title="Проекты" subtitle="Открой проект или создай новый в мастере ниже">
	<ul class="list">
		{#each projects as project (project.id)}
			<li class="row">
				<button type="button" class="open" onclick={() => open(project.id)}>
					<span class="name">{project.name}</span>
					<span class="meta">{projectSummary(project)} · {fmt(project.updatedAt)}</span>
				</button>
				<div class="ops">
					<UiButton onclick={() => share(project)}>Поделиться</UiButton>
					<UiButton onclick={() => projectsStore.duplicate(project.id)}>Дублировать</UiButton>
					<UiButton variant="danger" onclick={() => remove(project)}>Удалить</UiButton>
				</div>
			</li>
		{:else}
			<li class="empty">Проектов пока нет — собери первый в мастере ниже.</li>
		{/each}
	</ul>
</UiCard>

<style>
	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.row {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
		padding: var(--sp-2) var(--sp-3);
	}

	.open {
		flex: 1;
		min-width: 200px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		border: none;
		background: transparent;
		cursor: pointer;
		text-align: left;
		padding: 0;
	}

	.name {
		font-weight: 600;
		font-size: var(--fs-md);
	}

	.meta {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.ops {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.empty {
		padding: var(--sp-4);
		text-align: center;
		color: var(--c-muted);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-sm);
	}
</style>

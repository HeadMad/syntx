<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiInput from '$lib/svelte/ui/UiInput/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let {
		projects = [],
		oncreate = null,
		onopen = null,
		onduplicate = null,
		ondelete = null,
		onexport = null,
		onimport = null
	} = $props();

	let adding = $state(false);
	let newName = $state('');

	function create() {
		const name = newName.trim();
		if (!name) return;
		oncreate?.(name);
		newName = '';
		adding = false;
	}

	function pickFile(event) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;
		onimport?.(file);
		event.currentTarget.value = '';
	}

	function remove(project) {
		if (confirm(`Удалить проект «${project.name}» вместе с промптами?`)) ondelete?.(project.id);
	}

	const fmt = (ts) =>
		new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

	const promptsLabel = (n) =>
		n === 1 ? '1 промпт' : n >= 2 && n <= 4 ? `${n} промпта` : `${n} промптов`;
</script>

<div class="wrap">
	<div class="top">
		{#if adding}
			<div class="create">
				<UiInput id="project-name" placeholder="Название проекта, например ChatApp" bind:value={newName} />
				<UiButton variant="primary" onclick={create}>Создать</UiButton>
				<UiButton onclick={() => (adding = false)}>Отмена</UiButton>
			</div>
		{:else}
			<UiButton variant="primary" onclick={() => (adding = true)}>+ Добавить проект</UiButton>
		{/if}
	</div>

	<ul class="list">
		{#each projects as project (project.id)}
			<li class="card">
				<button type="button" class="open" onclick={() => onopen?.(project.id)}>
					<span class="name">{project.name}</span>
					<span class="meta">{promptsLabel(project.prompts.length)} · {fmt(project.updatedAt)}</span>
				</button>
				<div class="ops">
					<UiButton onclick={() => onduplicate?.(project.id)}>Дублировать</UiButton>
					<UiButton onclick={() => remove(project)}>Удалить</UiButton>
				</div>
			</li>
		{:else}
			<li class="empty">Проектов пока нет — добавь первый.</li>
		{/each}
	</ul>

	<div class="io">
		<UiButton onclick={() => onexport?.()}>Экспорт JSON</UiButton>
		<label class="import">
			<input type="file" accept="application/json,.json" onchange={pickFile} />
			<span>Импорт JSON</span>
		</label>
	</div>
</div>

<style>
	.wrap {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.create {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
		flex-wrap: wrap;
	}

	.create :global(input) {
		flex: 1;
		min-width: 200px;
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.card {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-3) var(--sp-4);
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
		font-size: var(--fs-lg);
		font-weight: 600;
	}

	.meta {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.ops {
		display: flex;
		gap: var(--sp-2);
	}

	.empty {
		padding: var(--sp-4);
		text-align: center;
		color: var(--c-muted);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-md);
	}

	.io {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.import {
		position: relative;
		cursor: pointer;
		border-radius: var(--r-sm);
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		padding: var(--sp-2) var(--sp-4);
		font-weight: 600;
		display: inline-flex;
		align-items: center;
	}

	.import input {
		position: absolute;
		inset: 0;
		opacity: 0;
		cursor: pointer;
	}
</style>

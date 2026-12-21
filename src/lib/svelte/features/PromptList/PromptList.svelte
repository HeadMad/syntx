<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiInput from '$lib/svelte/ui/UiInput/index.js';
	import UiSelect from '$lib/svelte/ui/UiSelect/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let { prompts = [], kinds = [], oncreate = null, onopen = null, onduplicate = null, ondelete = null } = $props();

	let adding = $state(false);
	let newName = $state('');
	let newKind = $state('start');

	const kindLabel = (id) => kinds.find((kind) => kind.id === id)?.label ?? id;
	const kindOptions = $derived(kinds.map((kind) => ({ value: kind.id, label: kind.label })));

	function create() {
		const name = newName.trim();
		if (!name) return;
		oncreate?.({ name, kind: newKind });
		newName = '';
		newKind = 'start';
		adding = false;
	}

	function remove(prompt) {
		if (confirm(`Удалить промпт «${prompt.name}»?`)) ondelete?.(prompt.id);
	}
</script>

<UiCard>
	<div class="head">
		<h2>Промпты</h2>
		<span class="count">{prompts.length}</span>
	</div>

	{#if adding}
		<div class="create">
			<UiInput id="prompt-new-name" placeholder="Название промпта (обязательно)" bind:value={newName} />
			<UiSelect id="prompt-new-kind" options={kindOptions} bind:value={newKind} />
			<UiButton variant="primary" onclick={create}>Создать</UiButton>
			<UiButton onclick={() => (adding = false)}>Отмена</UiButton>
		</div>
	{:else}
		<UiButton variant="primary" onclick={() => (adding = true)}>+ Добавить промпт</UiButton>
	{/if}

	<ul class="list">
		{#each prompts as prompt (prompt.id)}
			<li class="card">
				<button type="button" class="open" onclick={() => onopen?.(prompt.id)}>
					<span class="row">
						<span class="name">{prompt.name}</span>
						<span class="kind kind-{prompt.kind}">{kindLabel(prompt.kind)}</span>
					</span>
					<span class="meta">{prompt.skillIds.length} навыков</span>
				</button>
				<div class="ops">
					<UiButton onclick={() => onduplicate?.(prompt.id)}>Дублировать</UiButton>
					<UiButton onclick={() => remove(prompt)}>Удалить</UiButton>
				</div>
			</li>
		{:else}
			<li class="empty">Промптов пока нет — добавь первый.</li>
		{/each}
	</ul>
</UiCard>

<style>
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		margin-bottom: var(--sp-3);
	}

	h2 {
		margin: 0;
		font-size: var(--fs-lg);
	}

	.count {
		color: var(--c-muted);
		font-size: var(--fs-xs);
	}

	.create {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 180px auto auto;
		gap: var(--sp-2);
		align-items: center;
	}

	.list {
		list-style: none;
		margin: var(--sp-3) 0 0;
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

	.row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.name {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.kind {
		font-size: 11px;
		padding: 2px 8px;
		border-radius: 999px;
		border: 1px solid var(--c-border);
		color: var(--c-muted);
	}

	.kind-system {
		border-color: var(--c-accent);
		color: var(--c-accent);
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
		padding: var(--sp-3);
		text-align: center;
		font-size: var(--fs-xs);
		color: var(--c-muted);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-sm);
	}

	@media (max-width: 760px) {
		.create {
			grid-template-columns: 1fr;
		}
	}
</style>

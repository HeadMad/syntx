<script>
	import UiButton from '$lib/svelte/ui/UiButton/index.js';
	import UiInput from '$lib/svelte/ui/UiInput/index.js';

	let { state } = $props();

	const formatDate = (ts) =>
		new Date(ts).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit' });

	function pickFile(event) {
		const file = event.currentTarget.files?.[0];
		if (!file) return;
		state.importSets(file);
		event.currentTarget.value = '';
	}
</script>

<aside class="panel">
	<div class="panel-head">
		<h2>Сеты</h2>
		<span class="count">{state.visibleSets.length}</span>
	</div>

	<label class="name">
		<span class="cap">Название сета</span>
		<UiInput id="set-name" placeholder="Например: ChatApp v2" bind:value={state.setName} />
	</label>

	<div class="row">
		<UiButton variant="primary" onclick={() => state.saveSet()}>
			{state.activeSet ? (state.dirty ? 'Обновить сет' : 'Сохранено ✓') : 'Сохранить сет'}
		</UiButton>
		<UiButton onclick={() => state.newSet()}>Новый</UiButton>
	</div>

	{#if state.notice}
		<p class="notice">{state.notice}</p>
	{/if}

	<ul class="list">
		{#each state.visibleSets as set (set.id)}
			<li class={set.id === state.activeSetId ? 'active' : ''}>
				<button type="button" class="pick" onclick={() => state.selectSet(set.id)}>
					<span class="set-name">{set.name}</span>
					<span class="set-date">{formatDate(set.updatedAt)}</span>
				</button>
				<div class="ops">
					<button type="button" title="Дублировать" onclick={() => state.duplicateSet(set.id)}>⧉</button>
					<button type="button" title="Удалить" onclick={() => state.deleteSet(set.id)}>✕</button>
				</div>
			</li>
		{:else}
			<li class="empty">Пока нет сетов этого вида</li>
		{/each}
	</ul>

	<div class="io">
		<UiButton onclick={() => state.exportSets()}>Экспорт JSON</UiButton>
		<label class="import">
			<input type="file" accept="application/json,.json" onchange={pickFile} />
			<span>Импорт</span>
		</label>
	</div>
</aside>

<style>
	.panel {
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.panel-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
	}

	h2 {
		margin: 0;
		font-size: var(--fs-lg);
	}

	.count {
		color: var(--c-muted);
		font-size: var(--fs-xs);
	}

	.name {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
	}

	.cap {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.row {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.notice {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-accent);
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		max-height: 46vh;
		overflow: auto;
	}

	.list li {
		display: flex;
		align-items: center;
		gap: var(--sp-1);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
	}

	.list li.active {
		border-color: var(--c-accent);
	}

	.pick {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 2px;
		padding: var(--sp-2) var(--sp-3);
		border: none;
		background: transparent;
		cursor: pointer;
		text-align: left;
	}

	.set-name {
		font-size: var(--fs-sm);
		font-weight: 600;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		max-width: 100%;
	}

	.set-date {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.ops {
		display: flex;
	}

	.ops button {
		cursor: pointer;
		border: none;
		background: transparent;
		color: var(--c-muted);
		padding: var(--sp-2);
	}

	.ops button:hover {
		color: var(--c-text);
	}

	.empty {
		padding: var(--sp-3);
		justify-content: center;
		font-size: var(--fs-xs);
		color: var(--c-muted);
		border-style: dashed;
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

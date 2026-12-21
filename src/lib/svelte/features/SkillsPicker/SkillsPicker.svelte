<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';
	import UiInput from '$lib/svelte/ui/UiInput/index.js';
	import UiTextarea from '$lib/svelte/ui/UiTextarea/index.js';

	let {
		skills = [],
		categories = [],
		selected = [],
		note = '',
		ontoggle = null,
		oncreate = null,
		ondeletecustom = null
	} = $props();

	let formOpen = $state(false);
	let newName = $state('');
	let newSummary = $state('');

	const groups = $derived(
		categories
			.map((category) => ({
				id: category.id,
				title: category.title,
				items: skills.filter((skill) => (skill.custom ? 'custom' : skill.category) === category.id)
			}))
			.filter((group) => group.items.length)
	);

	function isOn(id) {
		return selected.includes(id);
	}

	async function submit() {
		if (!newName.trim() || !newSummary.trim()) return;
		await oncreate?.({ name: newName, summary: newSummary });
		newName = '';
		newSummary = '';
		formOpen = false;
	}
</script>

<UiCard title="Навыки (skills)">
	{#if note}<p class="note">{note}</p>{/if}

	{#each groups as group (group.id)}
		<div class="group">
			<h3>{group.title}</h3>
			<ul class="list">
				{#each group.items as skill (skill.id)}
					<li class={isOn(skill.id) ? 'item on' : 'item'}>
						<button
							type="button"
							class="pick"
							aria-pressed={isOn(skill.id)}
							onclick={() => ontoggle?.(skill.id)}
						>
							<span class="mark" aria-hidden="true">{isOn(skill.id) ? '✓' : '+'}</span>
							<span class="body">
								<span class="name">
									{skill.name}{#if skill.popular}<span class="pop" title="Популярный навык">★</span>{/if}
								</span>
								<span class="summary">{skill.summary}</span>
							</span>
						</button>
						{#if skill.custom}
							<button type="button" class="del" title="Удалить навык" onclick={() => ondeletecustom?.(skill.id)}
								>✕</button
							>
						{/if}
					</li>
				{/each}
			</ul>
		</div>
	{/each}

	{#if formOpen}
		<div class="form">
			<UiInput id="skill-name" placeholder="Название навыка" bind:value={newName} />
			<UiTextarea
				id="skill-summary"
				rows={2}
				placeholder="Краткая выжимка: что навык делает (1–2 предложения)"
				bind:value={newSummary}
			/>
			<div class="actions">
				<UiButton variant="primary" onclick={submit}>Добавить</UiButton>
				<UiButton onclick={() => (formOpen = false)}>Отмена</UiButton>
			</div>
		</div>
	{:else}
		<UiButton onclick={() => (formOpen = true)}>+ Свой навык</UiButton>
	{/if}
</UiCard>

<style>
	.note {
		margin: 0 0 var(--sp-3);
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.group {
		margin-bottom: var(--sp-3);
	}

	h3 {
		margin: 0 0 var(--sp-2);
		font-size: var(--fs-xs);
		color: var(--c-muted);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.item {
		display: flex;
		align-items: flex-start;
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
	}

	.item.on {
		border-color: var(--c-accent);
	}

	.pick {
		flex: 1;
		min-width: 0;
		display: flex;
		gap: var(--sp-2);
		align-items: flex-start;
		border: none;
		background: transparent;
		padding: var(--sp-2) var(--sp-3);
		text-align: left;
		cursor: pointer;
	}

	.mark {
		flex: none;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		border: 1px solid var(--c-border);
		display: grid;
		place-items: center;
		font-size: 11px;
		color: var(--c-muted);
		margin-top: 1px;
	}

	.item.on .mark {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
	}

	.body {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}

	.name {
		font-weight: 600;
		font-size: var(--fs-sm);
	}

	.pop {
		color: var(--c-accent);
		margin-left: var(--sp-1);
	}

	.summary {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.del {
		border: none;
		background: transparent;
		color: var(--c-muted);
		cursor: pointer;
		padding: var(--sp-2);
	}

	.form {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.actions {
		display: flex;
		gap: var(--sp-2);
	}
</style>

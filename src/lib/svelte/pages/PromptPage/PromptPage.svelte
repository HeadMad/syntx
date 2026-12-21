<script>
	import { generatorState as state } from '$lib/svelte/state/generatorState/index.js';
	import ScreenHeader from '$lib/svelte/widgets/ScreenHeader/index.js';
	import PromptForm from '$lib/svelte/features/PromptForm/index.js';
	import AccessHints from '$lib/svelte/features/AccessHints/index.js';
	import SystemPromptForm from '$lib/svelte/features/SystemPromptForm/index.js';
	import SkillsPicker from '$lib/svelte/features/SkillsPicker/index.js';
	import PromptPreview from '$lib/svelte/features/PromptPreview/index.js';

	const badge = $derived(state.kinds.find((kind) => kind.id === state.promptKind)?.label ?? '');
	const isSystem = $derived(state.promptKind === 'system');

	$effect(() => {
		state.trackDraft();
	});
</script>

<div class="page">
	<ScreenHeader
		backLabel="Промпты"
		bind:title={state.promptName}
		{badge}
		saving={state.saving}
		onback={() => state.backToProject()}
	/>

	<main class="layout">
		<section class="form-col">
			{#if isSystem}
				<SystemPromptForm
					values={state.values}
					presetNames={state.presetNames}
					limit={state.limit}
					maxText={state.systemMaxText}
					total={state.systemResult.total}
					onpreset={(name) => state.applyPreset(name)}
				/>
			{:else}
				<PromptForm
					groups={state.startGroups}
					selects={state.startSelects}
					texts={state.startTexts}
					values={state.values}
				/>
				<AccessHints scopes={state.scopes} />
			{/if}

			<SkillsPicker
				skills={state.allSkills}
				categories={state.skillCategories}
				selected={state.promptSkillIds}
				note={state.skillsNote}
				ontoggle={(id) => state.toggleSkill(id)}
				oncreate={(skill) => state.addCustomSkill(skill)}
				ondeletecustom={(id) => state.deleteCustomSkill(id)}
			/>

			{#if state.storageError}
				<p class="hint">{state.storageError}</p>
			{/if}
		</section>

		<section class="preview-col">
			<PromptPreview
				title={isSystem ? 'Готовый системный промпт' : 'Готовый стартовый промпт'}
				text={state.promptText}
				missing={state.promptMissing}
				oncopy={(text) => state.copy(text)}
				ondownload={(text) =>
					state.download(text, state.filenameFor(state.promptName, isSystem ? '-system-prompt.md' : '-start-prompt.md'))}
			/>
		</section>
	</main>
</div>

<style>
	.page {
		max-width: 1560px;
		margin: 0 auto;
		padding: var(--sp-5);
		padding-bottom: calc(var(--sp-5) + env(safe-area-inset-bottom, 0px));
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
		gap: var(--sp-4);
		align-items: start;
	}

	.form-col {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
	}

	.preview-col {
		position: sticky;
		top: var(--sp-4);
	}

	.hint {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	@media (max-width: 1020px) {
		.layout {
			grid-template-columns: 1fr;
		}

		.preview-col {
			position: static;
		}
	}
</style>

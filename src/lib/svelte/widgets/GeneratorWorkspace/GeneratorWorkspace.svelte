<script>
	import SetsPanel from '$lib/svelte/features/SetsPanel/index.js';
	import PromptForm from '$lib/svelte/features/PromptForm/index.js';
	import AccessHints from '$lib/svelte/features/AccessHints/index.js';
	import PromptPreview from '$lib/svelte/features/PromptPreview/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let { state } = $props();
</script>

<main class="layout">
	<section class="sets-col" aria-label="Сеты">
		<SetsPanel {state} />
	</section>

	<section class="form-col" aria-label="Параметры промпта">
		<PromptForm
			groups={state.groups}
			selects={state.selects}
			texts={state.texts}
			values={state.values}
		/>

		{#if state.tab === 'start'}
			<AccessHints scopes={state.scopes} />
		{/if}

		<div class="actions">
			<UiButton onclick={() => state.resetCurrent()}>Сбросить поля</UiButton>
			<span class="hint">
				{state.storageError || 'Сеты и черновики хранятся в IndexedDB браузера.'}
			</span>
		</div>
	</section>

	<section class="preview-col" aria-label="Готовый промпт">
		<PromptPreview {state} />
	</section>
</main>

<style>
	.layout {
		display: grid;
		grid-template-columns: 260px minmax(0, 1fr) minmax(0, 1.15fr);
		gap: var(--sp-4);
		align-items: start;
	}

	.sets-col {
		position: sticky;
		top: var(--sp-4);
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

	.actions {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}

	.hint {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	@media (max-width: 1180px) {
		.layout {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.sets-col {
			grid-column: 1 / -1;
			position: static;
		}

		.preview-col {
			position: static;
		}
	}

	@media (max-width: 820px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}
</style>

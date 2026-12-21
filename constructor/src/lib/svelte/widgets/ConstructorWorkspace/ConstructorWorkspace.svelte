<script>
	import PromptForm from '$lib/svelte/features/PromptForm/index.js';
	import AccessHints from '$lib/svelte/features/AccessHints/index.js';
	import PromptPreview from '$lib/svelte/features/PromptPreview/index.js';
	import UiButton from '$lib/svelte/ui/UiButton/index.js';

	let { state } = $props();
</script>

<main class="layout">
	<section class="form-col" aria-label="Параметры проекта">
		<PromptForm {state} />
		<AccessHints scopes={state.scopes} />
		<div class="actions">
			<UiButton onclick={() => state.reset()}>Сбросить поля</UiButton>
			<span class="hint">Значения сохраняются в localStorage браузера.</span>
		</div>
	</section>

	<section class="preview-col" aria-label="Готовый промпт">
		<PromptPreview {state} />
	</section>
</main>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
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

	@media (max-width: 900px) {
		.layout {
			grid-template-columns: 1fr;
		}

		.preview-col {
			position: static;
		}
	}
</style>

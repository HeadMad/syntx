<script>
	import { generatorState as state } from '$lib/svelte/state/generatorState/index.js';
	import ScreenHeader from '$lib/svelte/widgets/ScreenHeader/index.js';
	import PromptList from '$lib/svelte/features/PromptList/index.js';
</script>

<div class="page">
	<ScreenHeader
		backLabel="Проекты"
		bind:title={state.projectName}
		ontitle={(name) => state.renameProject(name)}
		onback={() => state.backToProjects()}
	/>

	<PromptList
		prompts={state.prompts}
		kinds={state.kinds}
		oncreate={(data) => state.createPrompt(data)}
		onopen={(id) => state.openPrompt(id)}
		onduplicate={(id) => state.duplicatePrompt(id)}
		ondelete={(id) => state.deletePrompt(id)}
	/>
</div>

<style>
	.page {
		max-width: 1100px;
		margin: 0 auto;
		padding: var(--sp-5);
		padding-bottom: calc(var(--sp-5) + env(safe-area-inset-bottom, 0px));
	}
</style>

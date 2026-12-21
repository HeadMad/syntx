<script>
	import { generatorState as state } from '$lib/svelte/state/generatorState/index.js';
	import UiBrand from '$lib/svelte/ui/UiBrand/index.js';
	import ProjectList from '$lib/svelte/features/ProjectList/index.js';
</script>

<div class="page">
	<UiBrand />

	<ProjectList
		projects={state.sortedProjects}
		oncreate={(name) => state.createProject(name)}
		onopen={(id) => state.openProject(id)}
		onduplicate={(id) => state.duplicateProject(id)}
		ondelete={(id) => state.deleteProject(id)}
		onexport={() => state.exportAll()}
		onimport={(file) => state.importAll(file)}
	/>

	{#if state.storageError}
		<p class="err">{state.storageError}</p>
	{/if}
</div>

<style>
	.page {
		max-width: 1100px;
		margin: 0 auto;
		padding: var(--sp-5);
		padding-bottom: calc(var(--sp-5) + env(safe-area-inset-bottom, 0px));
	}

	.err {
		margin-top: var(--sp-3);
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}
</style>

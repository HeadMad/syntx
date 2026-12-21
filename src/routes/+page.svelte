<script>
	import { onMount } from 'svelte';
	import { generatorState as state } from '$lib/svelte/state/generatorState/index.js';
	import ProjectsPage from '$lib/svelte/pages/ProjectsPage/index.js';
	import ProjectPage from '$lib/svelte/pages/ProjectPage/index.js';
	import PromptPage from '$lib/svelte/pages/PromptPage/index.js';

	onMount(() => state.init());
</script>

<svelte:head>
	<title>Syntx Start Prompt — проекты и промпты</title>
</svelte:head>

{#if !state.ready}
	<p class="loading">Загрузка…</p>
{:else if state.view === 'prompt' && state.activePromptId}
	<PromptPage />
{:else if state.view === 'project' && state.activeProject}
	<ProjectPage />
{:else}
	<ProjectsPage />
{/if}

{#if state.notice}
	<div class="toast" role="status">{state.notice}</div>
{/if}

<style>
	.loading {
		padding: 48px;
		text-align: center;
		color: var(--c-muted);
	}

	.toast {
		position: fixed;
		left: 50%;
		bottom: 24px;
		transform: translateX(-50%);
		background: var(--c-text);
		color: var(--c-bg);
		padding: 10px 16px;
		border-radius: var(--r-md);
		font-size: var(--fs-sm);
		box-shadow: 0 6px 24px rgb(0 0 0 / 0.2);
		z-index: 50;
		max-width: calc(100vw - 32px);
	}
</style>

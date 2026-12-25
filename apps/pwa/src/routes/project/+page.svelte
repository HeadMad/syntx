<script>
	import { page } from '$app/state';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import PromptGenerator from '$lib/features/PromptGenerator/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';

	const queryId = $derived(page.url.searchParams.get('id'));
	let editing = $state(false);

	$effect(() => {
		if (!projectsStore.ready) return;
		const id = queryId;
		if (!id || id === projectsStore.activeId) return;
		if (projectsStore.projects.some((item) => item.id === id)) projectsStore.select(id);
	});

	function startEdit() {
		editing = true;
	}

	function finishEdit() {
		editing = false;
	}
</script>

<svelte:head>
	<title>СИНТЕКС — проект</title>
</svelte:head>

<WorkspaceLayout projectPage={true} onedit={startEdit} showReauth={true}>
	{#if editing && projectsStore.active}
		<ProjectWizard project={projectsStore.active} onSaved={finishEdit} onCancel={finishEdit} />
	{:else}
		<PromptGenerator />
	{/if}
</WorkspaceLayout>

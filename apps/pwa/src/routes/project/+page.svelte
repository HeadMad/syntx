<script>
	import { page } from '$app/state';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import PromptGenerator from '$lib/features/PromptGenerator/index.js';

	const queryId = $derived(page.url.searchParams.get('id'));

	$effect(() => {
		if (!projectsStore.ready) return;
		const id = queryId;
		if (!id || id === projectsStore.activeId) return;
		if (projectsStore.projects.some((item) => item.id === id)) projectsStore.select(id);
	});
</script>

<svelte:head>
	<title>Syntx AI Toolkit — генератор промптов</title>
</svelte:head>

<WorkspaceLayout showReauth={true}>
	<PromptGenerator />
</WorkspaceLayout>

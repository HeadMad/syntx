<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import ProjectList from '$lib/features/ProjectList/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';

	$effect(() => {
		if (projectsStore.openRequested && projectsStore.activeId) {
			const id = projectsStore.activeId;
			projectsStore.consumeOpen();
			goto(`${base}/project/?id=${id}`);
		}
	});
</script>

<svelte:head>
	<title>Syntx AI Toolkit — проекты</title>
</svelte:head>

<WorkspaceLayout>
	<ProjectList projects={projectsStore.sorted} />
	<ProjectWizard />
</WorkspaceLayout>

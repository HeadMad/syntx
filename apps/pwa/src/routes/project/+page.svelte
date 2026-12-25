<script>
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import PromptGenerator from '$lib/features/PromptGenerator/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';
	import { WIZARD_STEPS } from '$lib/js/protocolAdapter/index.js';

	const queryId = $derived(page.url.searchParams.get('id'));
	let editing = $state(false);
	let editStep = $state(0);

	$effect(() => {
		if (!projectsStore.ready) return;
		const id = queryId;
		if (!id || id === projectsStore.activeId) return;
		if (projectsStore.projects.some((item) => item.id === id)) projectsStore.select(id);
	});

	function startEdit() {
		editStep = 0;
		editing = true;
	}

	function finishEdit() {
		editing = false;
	}

	function deleteProject() {
		const active = projectsStore.active;
		if (!active) return;
		if (!confirm(`Удалить проект «${active.name}»?`)) return;
		projectsStore.remove(active.id);
		goto(`${base}/`);
	}
</script>

<svelte:head>
	<title>SYNTAX — проект</title>
</svelte:head>

<WorkspaceLayout
	projectPage={true}
	wizard={editing}
	step={editStep}
	stepTitles={WIZARD_STEPS}
	onstep={(s) => (editStep = s)}
	onback={finishEdit}
	ondelete={deleteProject}
	onedit={startEdit}
	showReauth={!editing}
>
	{#if editing && projectsStore.active}
		<ProjectWizard
			project={projectsStore.active}
			bind:step={editStep}
			headerStepper={true}
			onSaved={finishEdit}
			onCancel={finishEdit}
		/>
	{:else}
		<PromptGenerator />
	{/if}
</WorkspaceLayout>

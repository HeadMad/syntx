<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import ProjectList from '$lib/features/ProjectList/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';

	let showWizard = $state(false);

	$effect(() => {
		if (projectsStore.openRequested && projectsStore.activeId) {
			const id = projectsStore.activeId;
			projectsStore.consumeOpen();
			goto(`${base}/project/?id=${id}`);
		}
	});
</script>

<svelte:head>
	<title>СИНТЕКС — ai toolkit</title>
</svelte:head>

<WorkspaceLayout>
	{#snippet actions()}
		<UiButton variant="primary" onclick={() => (showWizard = !showWizard)}>
			<UiIcon name={showWizard ? 'close' : 'add'} size={18} />
			{showWizard ? 'Скрыть мастер' : 'Добавить проект'}
		</UiButton>
	{/snippet}

	{#if showWizard}
		<div class="wizard-section">
			<ProjectWizard />
		</div>
	{/if}

	<ProjectList projects={projectsStore.sorted} />
</WorkspaceLayout>

<style>
	.wizard-section {
		animation: fadeIn var(--dur-fast) ease-out;
	}

	@keyframes fadeIn {
		from { opacity: 0; transform: translateY(-6px); }
		to { opacity: 1; transform: translateY(0); }
	}
</style>

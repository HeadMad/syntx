<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import ProjectList from '$lib/features/ProjectList/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';
	import ThemeToggle from '$lib/ui/ThemeToggle/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import { WIZARD_STEPS } from '$lib/js/protocolAdapter/index.js';

	let showWizard = $state(false);
	let wizardKey = $state(0);
	let wizardStep = $state(0);

	function openWizard() {
		wizardKey += 1;
		wizardStep = 0;
		showWizard = true;
	}

	function closeWizard() {
		showWizard = false;
	}

	function discardWizard() {
		showWizard = false;
		wizardKey += 1;
		wizardStep = 0;
	}

	$effect(() => {
		if (projectsStore.openRequested && projectsStore.activeId) {
			const id = projectsStore.activeId;
			projectsStore.consumeOpen();
			goto(`${base}/project/?id=${id}`);
		}
	});
</script>

<svelte:head>
	<title>SYNTAX — ai toolkit</title>
</svelte:head>

<WorkspaceLayout
	wizard={showWizard}
	step={wizardStep}
	stepTitles={WIZARD_STEPS}
	onstep={(s) => (wizardStep = s)}
	onback={closeWizard}
	ondelete={discardWizard}
>
	{#snippet actions()}
		<UiButton variant="ghost" title="Добавить проект" onclick={openWizard}>
			<UiIcon name="add" size={20} />
		</UiButton>
		<ThemeToggle />
	{/snippet}

	{#if showWizard}
		{#key wizardKey}
			<div class="wizard-section">
				<ProjectWizard bind:step={wizardStep} headerStepper={true} />
			</div>
		{/key}
	{/if}

	{#if !showWizard}
		<ProjectList projects={projectsStore.sorted} showEmpty={true} onadd={openWizard} />
	{/if}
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

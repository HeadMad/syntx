<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import WorkspaceLayout from '$lib/widgets/WorkspaceLayout/index.js';
	import ProjectList from '$lib/features/ProjectList/index.js';
	import ProjectWizard from '$lib/features/ProjectWizard/index.js';
	import ThemeToggle from '$lib/ui/ThemeToggle/index.js';
	import UiMenu from '$lib/ui/UiMenu/index.js';
	import { WIZARD_STEPS } from '$lib/js/protocolAdapter/index.js';

	let showWizard = $state(false);
	let wizardKey = $state(0);
	let wizardStep = $state(0);
	let fileInput = $state(null);

	const addItems = [
		{ id: 'new', label: 'Новый проект', icon: 'add', onclick: openWizard },
		{ id: 'upload', label: 'Загрузить проект', icon: 'upload_file', onclick: () => fileInput?.click() }
	];

	async function onFile(event) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		try {
			const data = JSON.parse(await file.text());
			const project = projectsStore.importJson(data);
			if (!project) throw new Error('bad config');
			showWizard = false;
			goto(`${base}/project/?id=${project.id}`);
		} catch {
			projectsStore.flash('Не удалось загрузить проект: проверьте JSON-конфиг');
		}
	}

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
		<UiMenu items={addItems} icon="add" variant="icon-plain" title="Добавить проект" />
		<input
			bind:this={fileInput}
			class="file-input"
			type="file"
			accept=".json,application/json"
			onchange={onFile}
		/>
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
	.file-input {
		display: none;
	}

	.wizard-section {
		animation: fadeIn var(--dur-fast) ease-out;
	}

	@keyframes fadeIn {
		from { opacity: 0; transform: translateY(-6px); }
		to { opacity: 1; transform: translateY(0); }
	}
</style>

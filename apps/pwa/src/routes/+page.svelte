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
	<title>Syntx AI Toolkit — проекты</title>
</svelte:head>

<WorkspaceLayout title="Syntx AI Toolkit" subtitle="Управление ИИ-проектами, стеком и промптами">
	<div class="home-header">
		<div class="intro">
			<h2>Ваши проекты</h2>
			<p>Выберите проект для генерации стартовых и системных промптов или создайте новый через пошаговый мастер.</p>
		</div>
		<UiButton variant="primary" onclick={() => (showWizard = !showWizard)}>
			<UiIcon name={showWizard ? 'close' : 'add'} size={18} />
			{showWizard ? 'Скрыть мастер' : 'Добавить проект'}
		</UiButton>
	</div>

	{#if showWizard}
		<div class="wizard-section">
			<ProjectWizard />
		</div>
	{/if}

	<ProjectList projects={projectsStore.sorted} />
</WorkspaceLayout>

<style>
	.home-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-3);
		flex-wrap: wrap;
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-lg);
		padding: var(--sp-5);
		box-shadow: var(--shadow-sm);
	}

	.intro {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	h2 {
		margin: 0;
		font-size: var(--fs-2l);
		letter-spacing: -0.02em;
	}

	.intro p {
		margin: 0;
		color: var(--c-muted);
		font-size: var(--fs-sm);
	}

	.wizard-section {
		animation: fadeIn var(--dur-fast) ease-out;
	}

	@keyframes fadeIn {
		from { opacity: 0; transform: translateY(-6px); }
		to { opacity: 1; transform: translateY(0); }
	}
</style>

<script>
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import CopyCard from '$lib/ui/CopyCard/index.js';
	import { composeReauth } from '$lib/js/protocolAdapter/index.js';

	const project = $derived(projectsStore.active);
	const enabled = $derived(Boolean(project?.github?.enabled));
	const snippet = $derived(project ? composeReauth(project) : '');
</script>

{#if project && enabled}
	<CopyCard
		title="Восстановить доступ к репо (Re-auth)"
		hint="Если контейнер Syntx AI сбросился: вставь этот сниппет в новую песочницу — токен, клон и продолжение с .ai/STATE.md."
		text={snippet}
		copyLabel="Скопировать доступ для песочницы"
	/>
{/if}

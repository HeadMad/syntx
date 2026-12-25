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
		hint="Нужны только репозиторий и PAT. Сохрани их вне репозитория — например в ~/.syntx/auth.env (или .env из .gitignore): эти данные не коммитятся и не пушатся в репо. Дальше бери их из файла."
		text={snippet}
		copyLabel="Скопировать доступ для песочницы"
	/>
{/if}

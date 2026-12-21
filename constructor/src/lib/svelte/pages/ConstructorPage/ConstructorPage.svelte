<script>
	import { onMount } from 'svelte';
	import { constructorState as state } from '$lib/svelte/state/constructorState/index.js';
	import ConstructorHeader from '$lib/svelte/widgets/ConstructorHeader/index.js';
	import ConstructorWorkspace from '$lib/svelte/widgets/ConstructorWorkspace/index.js';

	onMount(() => state.init());

	$effect(() => {
		if (state.hydrated) state.persist();
	});
</script>

<div class="page">
	<ConstructorHeader />
	<ConstructorWorkspace {state} />

	<footer class="foot">
		<div class="steps">
			<span><b>1.</b> Заполни поля</span>
			<span><b>2.</b> «Скопировать промпт»</span>
			<span><b>3.</b> Вставь в чат с агентом</span>
		</div>
		<p class="hint">
			Шаблон: <code>HeadMad/syntx-workflow/template</code> · промпт продолжения:
			<code>prompts/continue.md</code> · расширение: <code>extension/</code>
		</p>
	</footer>
</div>

<style>
	.page {
		max-width: 1400px;
		margin: 0 auto;
		padding: var(--sp-5);
	}

	.foot {
		margin-top: var(--sp-5);
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.steps {
		display: flex;
		gap: var(--sp-4);
		flex-wrap: wrap;
		font-size: var(--fs-sm);
	}

	.hint {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}
</style>

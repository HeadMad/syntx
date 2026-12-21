<script>
	import { onMount } from 'svelte';
	import { generatorState as state } from '$lib/svelte/state/generatorState/index.js';
	import GeneratorHeader from '$lib/svelte/widgets/GeneratorHeader/index.js';
	import GeneratorWorkspace from '$lib/svelte/widgets/GeneratorWorkspace/index.js';

	const TABS = [
		{ id: 'start', label: 'Стартовый промпт' },
		{ id: 'system', label: 'Системный промпт' }
	];

	onMount(() => state.init());

	$effect(() => {
		if (state.ready) state.persist();
	});
</script>

<div class="page">
	<GeneratorHeader {state} tabs={TABS} />
	<GeneratorWorkspace {state} />

	<footer class="foot">
		<div class="steps">
			<span><b>1.</b> Заполни поля или загрузи сет</span>
			<span><b>2.</b> «Сохранить сет» — останется в IndexedDB</span>
			<span><b>3.</b> «Скопировать промпт» и вставь в чат</span>
		</div>
		<p class="hint">
			PWA: приложение работает офлайн, ставится на рабочий стол из меню браузера · домен
			<code>syntx.headmad.ru</code>
		</p>
	</footer>
</div>

<style>
	.page {
		max-width: 1560px;
		margin: 0 auto;
		padding: var(--sp-5);
		padding-bottom: calc(var(--sp-5) + env(safe-area-inset-bottom, 0px));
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

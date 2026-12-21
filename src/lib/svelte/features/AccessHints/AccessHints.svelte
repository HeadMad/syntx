<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';

	let { scopes = [] } = $props();
</script>

<UiCard title="Права PAT для доступа к GitHub">
	<p class="lead">
		Создай fine-grained PAT на один репозиторий:
		<a
			href="https://github.com/settings/personal-access-tokens/new"
			target="_blank"
			rel="noreferrer">Settings → Developer settings → Fine-grained tokens</a
		>. Нужные права под текущие настройки:
	</p>
	<ul class="scopes">
		{#each scopes as scope (scope.name)}
			<li>
				<code>{scope.name}</code> — <b>{scope.level}</b>
				{#if !scope.required}<span class="opt"> (опционально)</span>{/if}
				<span class="why">{scope.why}</span>
			</li>
		{/each}
	</ul>
	<p class="note">
		Repository access → Only select repositories → один нужный репозиторий. Срок — 7–30 дней.
		Токен клади в <code>.env</code>, не в чат и не в <code>.git/config</code>.
	</p>
</UiCard>

<style>
	.lead {
		margin: 0 0 var(--sp-3);
		font-size: var(--fs-sm);
	}

	.scopes {
		margin: 0 0 var(--sp-3);
		padding-left: var(--sp-5);
		font-size: var(--fs-sm);
	}

	.scopes li {
		margin-bottom: var(--sp-1);
	}

	.why {
		display: block;
		color: var(--c-muted);
		font-size: var(--fs-xs);
	}

	.opt {
		color: var(--c-muted);
		font-size: var(--fs-xs);
	}

	.note {
		margin: 0;
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}
</style>

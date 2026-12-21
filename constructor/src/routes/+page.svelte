<script>
	import { onMount } from 'svelte';
	import template from '$lib/prompt-template.md?raw';
	import { SELECTS, TEXTS, defaultValues } from '$lib/fields.js';
	import { renderPrompt, unfilledKeys, slugify } from '$lib/render.js';

	const STORAGE_KEY = 'syntx-workflow.constructor.v1';
	const projectTexts = TEXTS.filter((f) => f.group === 'project');
	const detailTexts = TEXTS.filter((f) => f.group === 'details');

	let values = $state(defaultValues());
	let hydrated = $state(false);
	let copied = $state(false);
	let copyTimer;

	onMount(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) values = { ...defaultValues(), ...JSON.parse(raw) };
		} catch {
			/* битый localStorage — стартуем с дефолтов */
		}
		hydrated = true;
	});

	$effect(() => {
		if (!hydrated) return;
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
		} catch {
			/* приватный режим или переполнение */
		}
	});

	const prompt = $derived(renderPrompt(template, values));
	const missing = $derived(unfilledKeys(template, values));
	const charCount = $derived(prompt.length);
	const lineCount = $derived(prompt.split('\n').length);

	async function copyPrompt() {
		const text = prompt;
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			const area = document.createElement('textarea');
			area.value = text;
			area.style.position = 'fixed';
			area.style.opacity = '0';
			document.body.appendChild(area);
			area.select();
			document.execCommand('copy');
			area.remove();
		}
		copied = true;
		clearTimeout(copyTimer);
		copyTimer = setTimeout(() => (copied = false), 1800);
	}

	function downloadPrompt() {
		const blob = new Blob([prompt], { type: 'text/markdown;charset=utf-8' });
		const url = URL.createObjectURL(blob);
		const link = document.createElement('a');
		link.href = url;
		link.download = `${slugify(values.PROJECT_NAME)}-prompt.md`;
		link.click();
		URL.revokeObjectURL(url);
	}

	function resetAll() {
		values = defaultValues();
	}
</script>

<svelte:head>
	<title>Syntx Workflow — конструктор стартового промпта</title>
</svelte:head>

<div class="page">
	<header class="top">
		<div class="brand">
			<span class="logo" aria-hidden="true">SW</span>
			<div>
				<h1>Syntx Workflow</h1>
				<p class="sub">Конструктор стартового промпта для ИИ-агента</p>
			</div>
		</div>
		<a
			class="gh"
			href="https://github.com/HeadMad/syntx-workflow"
			target="_blank"
			rel="noreferrer">Шаблон на GitHub ↗</a
		>
	</header>

	<main class="layout">
		<section class="form-col" aria-label="Параметры проекта">
			<div class="card">
				<h2>Проект</h2>
				{#each projectTexts as field (field.key)}
					<label class="field" for={field.key}>
						<span class="label">{field.label}</span>
						{#if field.multiline}
							<textarea
								id={field.key}
								rows={field.rows ?? 3}
								placeholder={field.placeholder ?? ''}
								bind:value={values[field.key]}
							></textarea>
						{:else}
							<input
								id={field.key}
								type="text"
								placeholder={field.placeholder ?? ''}
								bind:value={values[field.key]}
							/>
						{/if}
					</label>
				{/each}
			</div>

			<div class="card">
				<h2>Переменные (селекты)</h2>
				<div class="grid">
					{#each SELECTS as field (field.key)}
						<label class="field" for={field.key}>
							<span class="label">{field.label}</span>
							<select id={field.key} bind:value={values[field.key]}>
								{#each field.options as option (option)}
									<option value={option}>{option}</option>
								{/each}
							</select>
							{#if field.hint}
								<span class="hint">{field.hint}</span>
							{/if}
						</label>
					{/each}
				</div>
			</div>

			<div class="card">
				<h2>Детали</h2>
				{#each detailTexts as field (field.key)}
					<label class="field" for={field.key}>
						<span class="label">{field.label}</span>
						{#if field.multiline}
							<textarea
								id={field.key}
								rows={field.rows ?? 3}
								placeholder={field.placeholder ?? ''}
								bind:value={values[field.key]}
							></textarea>
						{:else}
							<input
								id={field.key}
								type="text"
								placeholder={field.placeholder ?? ''}
								bind:value={values[field.key]}
							/>
						{/if}
					</label>
				{/each}
			</div>

			<div class="actions">
				<button class="btn ghost" type="button" onclick={resetAll}>Сбросить поля</button>
				<span class="hint">Значения сохраняются в localStorage браузера.</span>
			</div>
		</section>

		<section class="preview-col" aria-label="Готовый промпт">
			<div class="card preview">
				<div class="preview-head">
					<h2>Готовый промпт</h2>
					<span class="stats">{charCount} симв. · {lineCount} строк</span>
				</div>

				{#if missing.length}
					<p class="warn">Не заполнено: {missing.join(', ')}</p>
				{/if}

				<pre class="out">{prompt}</pre>

				<div class="preview-actions">
					<button class="btn primary" type="button" onclick={copyPrompt}>
						{copied ? 'Скопировано ✓' : 'Скопировать промпт'}
					</button>
					<button class="btn ghost" type="button" onclick={downloadPrompt}>Скачать .md</button>
				</div>
			</div>
		</section>
	</main>

	<footer class="foot">
		<div class="steps">
			<span><b>1.</b> Заполни поля</span>
			<span><b>2.</b> «Скопировать промпт»</span>
			<span><b>3.</b> Вставь в чат с агентом</span>
		</div>
		<p class="hint">
			Шаблон репозитория: <code>HeadMad/syntx-workflow/template</code> · промпт продолжения:
			<code>prompts/continue.md</code>
		</p>
	</footer>
</div>

<style>
	.page {
		max-width: 1400px;
		margin: 0 auto;
		padding: var(--sp-5);
	}

	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-4);
		flex-wrap: wrap;
		margin-bottom: var(--sp-5);
	}

	.brand {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}

	.logo {
		width: 40px;
		height: 40px;
		border-radius: var(--r-md);
		background: var(--c-accent);
		color: var(--c-accent-text);
		display: grid;
		place-items: center;
		font-weight: 700;
		flex: none;
	}

	h1 {
		margin: 0;
		font-size: var(--fs-xl);
		line-height: 1.2;
	}

	.sub {
		margin: 0;
		color: var(--c-muted);
		font-size: var(--fs-sm);
	}

	.gh {
		font-size: var(--fs-sm);
		text-decoration: none;
		border: 1px solid var(--c-border);
		padding: var(--sp-2) var(--sp-3);
		border-radius: var(--r-sm);
		background: var(--c-surface);
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
		gap: var(--sp-4);
		align-items: start;
	}

	.form-col {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
	}

	.card {
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
	}

	h2 {
		margin: 0 0 var(--sp-3);
		font-size: var(--fs-lg);
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		margin-bottom: var(--sp-3);
	}

	.field:last-child {
		margin-bottom: 0;
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.hint {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	input[type='text'],
	textarea,
	select {
		width: 100%;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		outline: none;
		transition: border-color var(--dur-fast);
	}

	input[type='text']:focus,
	textarea:focus,
	select:focus {
		border-color: var(--c-accent);
	}

	textarea {
		resize: vertical;
		min-height: 72px;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--sp-3);
	}

	.preview {
		position: sticky;
		top: var(--sp-4);
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.preview-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: var(--sp-3);
	}

	.preview-head h2 {
		margin: 0;
	}

	.stats {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.warn {
		margin: 0;
		background: var(--c-warn-bg);
		border: 1px solid var(--c-warn-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		font-size: var(--fs-xs);
	}

	.out {
		margin: 0;
		background: var(--c-code-bg);
		color: var(--c-code-text);
		border-radius: var(--r-sm);
		padding: var(--sp-4);
		font-family: var(--font-mono);
		font-size: var(--fs-xs);
		line-height: 1.55;
		overflow: auto;
		max-height: 62vh;
		white-space: pre-wrap;
		word-break: break-word;
	}

	.preview-actions {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.btn {
		cursor: pointer;
		border-radius: var(--r-sm);
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		padding: var(--sp-2) var(--sp-4);
		font-weight: 600;
		transition:
			background var(--dur-fast),
			border-color var(--dur-fast);
	}

	.btn:hover {
		border-color: var(--c-accent);
	}

	.btn.primary {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
	}

	.btn.primary:hover {
		background: var(--c-accent-hover);
		border-color: var(--c-accent-hover);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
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

	@media (max-width: 900px) {
		.layout {
			grid-template-columns: 1fr;
		}

		.preview {
			position: static;
		}

		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>

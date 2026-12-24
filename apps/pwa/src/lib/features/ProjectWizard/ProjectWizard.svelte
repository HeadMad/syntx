<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiInput from '$lib/ui/UiInput/index.js';
	import UiSelect from '$lib/ui/UiSelect/index.js';
	import Chip from '$lib/ui/Chip/index.js';
	import ChipSelect from '$lib/ui/ChipSelect/index.js';
	import {
		ARCHETYPES,
		RULES,
		archetypeById,
		visibleSections,
		defaultDraft,
		newModule,
		resetStack
	} from '$lib/js/protocolAdapter/index.js';

	let draft = $state(defaultDraft());
	let step = $state(0);
	let openSettings = $state('');
	let error = $state('');

	const isMono = $derived(draft.format === 'mono');
	const sections = $derived(visibleSections(projectsStore.mode, draft));
	const archetypeOptions = $derived(ARCHETYPES.map((item) => ({ value: item.id, label: `${item.icon} ${item.title}` })));
	const ruleOptions = $derived(
		RULES.filter((pack) => !pack.always).map((pack) => ({ id: pack.id, label: pack.title.split(' — ')[0], title: pack.summary }))
	);

	const steps = [
		{ id: 0, label: 'Формат' },
		{ id: 1, label: 'Тип и стек' },
		{ id: 2, label: 'Архитектура и GitHub' }
	];

	function stackOptions(module) {
		const archetype = archetypeById(module.archetypeId);
		return [...new Set([...(archetype?.stack ?? []), ...(module.stack ?? [])])];
	}

	function pickArchetype(module, archetypeId) {
		Object.assign(module, resetStack(module, archetypeId));
		if (draft.format === 'single') draft.atomicArch = archetypeId !== 'custom';
	}

	function toggleTech(module, tech) {
		module.stack = module.stack.includes(tech) ? module.stack.filter((item) => item !== tech) : [...module.stack, tech];
	}

	function addCustomTech(module) {
		const tech = module.customTech.trim();
		if (!tech) return;
		if (!module.stack.includes(tech)) module.stack = [...module.stack, tech];
		module.customTech = '';
	}

	function addModule() {
		const index = draft.modules.length + 1;
		draft.modules = [...draft.modules, newModule('web-pwa', `apps/module-${index}`)];
	}

	function removeModule(id) {
		if (draft.modules.length <= 1) return;
		draft.modules = draft.modules.filter((item) => item.id !== id);
	}

	function settingsFor(module) {
		openSettings = openSettings === module.id ? '' : module.id;
	}

	function next() {
		error = '';
		if (step === 0 && isMono && !draft.rootName.trim()) {
			error = 'Укажите имя корня монорепозитория';
			return;
		}
		step = Math.min(2, step + 1);
	}

	function prev() {
		error = '';
		step = Math.max(0, step - 1);
	}

	function create() {
		if (!draft.name.trim()) {
			error = 'Укажите название проекта';
			return;
		}
		const project = projectsStore.create(draft);
		draft = defaultDraft();
		step = 0;
		goto(`${base}/project/?id=${project.id}`);
	}
</script>

<UiCard title="Мастер проекта" subtitle="Три шага: формат репозитория → тип и стек → архитектура, память и GitHub">
	<ol class="steps">
		{#each steps as item (item.id)}
			<li class={step === item.id ? 'step active' : step > item.id ? 'step done' : 'step'}>
				<button type="button" class="step-btn" onclick={() => (step = item.id)}>
					<span class="num">{item.id + 1}</span>
					<span>{item.label}</span>
				</button>
			</li>
		{/each}
	</ol>

	{#if step === 0}
		<div class="block">
			<span class="label">Формат репозитория</span>
			<div class="cards two">
				<button
					type="button"
					class={draft.format === 'single' ? 'pick active' : 'pick'}
					aria-pressed={draft.format === 'single'}
					onclick={() => (draft.format = 'single')}
				>
					<strong>Одиночный проект</strong>
					<span class="sum">Один репозиторий — одно приложение или сервис</span>
				</button>
				<button
					type="button"
					class={draft.format === 'mono' ? 'pick active' : 'pick'}
					aria-pressed={draft.format === 'mono'}
					onclick={() => (draft.format = 'mono')}
				>
					<strong>Мультипроект (Монорепозиторий)</strong>
					<span class="sum">apps/… и packages/… в одном репозитории</span>
				</button>
			</div>

			{#if isMono}
				<label class="field">
					<span class="label">Имя корня монорепозитория</span>
					<UiInput placeholder="syntx-toolkit" bind:value={draft.rootName} />
				</label>
				<span class="label">Модули</span>
				{#each draft.modules as module (module.id)}
					<div class="row">
						<UiInput placeholder="apps/pwa или packages/protocol" bind:value={module.path} />
						<UiButton
							variant="danger"
							disabled={draft.modules.length <= 1}
							onclick={() => removeModule(module.id)}
						>
							Удалить
						</UiButton>
					</div>
				{/each}
				<div class="row">
					<UiButton onclick={addModule}>+ Добавить модуль/приложение</UiButton>
				</div>
			{/if}
		</div>
	{:else if step === 1}
		<div class="block">
			<span class="label">Тип проекта</span>
			{#if isMono}
				{#each draft.modules as module (module.id)}
					<div class="module-row">
						<code class="path">{module.path || 'module'}</code>
						<UiSelect
							options={archetypeOptions}
							value={module.archetypeId}
							onchange={(value) => pickArchetype(module, value)}
						/>
						<UiButton title="Настроить стек" onclick={() => settingsFor(module)}>⚙️</UiButton>
					</div>
					{#if openSettings === module.id}
						<div class="stack">
							<span class="label">Технологии</span>
							<div class="chips">
								{#each stackOptions(module) as tech (tech)}
									<Chip
										label={tech}
										active={module.stack.includes(tech)}
										onclick={() => toggleTech(module, tech)}
									/>
								{/each}
							</div>
							<div class="row">
								<Chip label="JS" active={module.lang === 'JS'} onclick={() => (module.lang = 'JS')} />
								<Chip label="TS" active={module.lang === 'TS'} onclick={() => (module.lang = 'TS')} />
							</div>
							<div class="row">
								<UiInput
									placeholder={archetypeById(module.archetypeId)?.extraPlaceholder ?? 'Своя технология'}
									bind:value={module.customTech}
								/>
								<UiButton onclick={() => addCustomTech(module)}>+ Своя технология</UiButton>
							</div>
						</div>
					{/if}
				{/each}
			{:else}
				<div class="cards">
					{#each ARCHETYPES as archetype (archetype.id)}
						<div class={draft.modules[0].archetypeId === archetype.id ? 'pick card active' : 'pick card'}>
							<button type="button" class="pick-main" onclick={() => pickArchetype(draft.modules[0], archetype.id)}>
								<span class="icon">{archetype.icon}</span>
								<strong>{archetype.title}</strong>
								<span class="sum">{archetype.summary}</span>
							</button>
							<UiButton
								variant="ghost"
								title="Настроить стек"
								onclick={() => {
									pickArchetype(draft.modules[0], archetype.id);
									settingsFor(draft.modules[0]);
								}}
							>
								⚙️
							</UiButton>
						</div>
					{/each}
				</div>

				{#if openSettings === draft.modules[0].id}
					<div class="stack">
						<span class="label">Технологии: {archetypeById(draft.modules[0].archetypeId)?.title}</span>
						<div class="chips">
							{#each stackOptions(draft.modules[0]) as tech (tech)}
								<Chip
									label={tech}
									active={draft.modules[0].stack.includes(tech)}
									onclick={() => toggleTech(draft.modules[0], tech)}
								/>
							{/each}
						</div>
						<div class="row">
							<Chip label="JS" active={draft.modules[0].lang === 'JS'} onclick={() => (draft.modules[0].lang = 'JS')} />
							<Chip label="TS" active={draft.modules[0].lang === 'TS'} onclick={() => (draft.modules[0].lang = 'TS')} />
						</div>
						<div class="row">
							<UiInput
								placeholder={archetypeById(draft.modules[0].archetypeId)?.extraPlaceholder ?? 'Своя технология'}
								bind:value={draft.modules[0].customTech}
							/>
							<UiButton onclick={() => addCustomTech(draft.modules[0])}>+ Своя технология</UiButton>
						</div>
					</div>
				{/if}
			{/if}
		</div>
	{:else}
		<div class="block">
			<label class="field">
				<span class="label">Название проекта *</span>
				<UiInput placeholder="Например: ChatApp PWA" bind:value={draft.name} />
			</label>

			{#each sections as section (section.id)}
				<fieldset class="section">
					<legend>{section.title}</legend>
					{#each section.fields as field (field.key)}
						{#if field.type === 'toggle'}
							<label class="toggle-row">
								<input
									type="checkbox"
									checked={Boolean(draft[field.key])}
									onchange={(event) => (draft[field.key] = event.currentTarget.checked)}
								/>
								<span class="toggle-text">
									<strong>{field.label}</strong>
									{#if field.hint}<span class="hint">{field.hint}</span>{/if}
								</span>
							</label>
						{:else if field.type === 'multiselect'}
							<ChipSelect
								label={field.label}
								hint={field.hint ?? ''}
								options={ruleOptions}
								value={draft[field.key] ?? []}
								onchange={(value) => (draft[field.key] = value)}
							/>
						{:else}
							<label class="field">
								<span class="label">{field.label}</span>
								<UiInput
									type={field.type === 'password' ? 'password' : field.type === 'url' ? 'url' : 'text'}
									placeholder={field.placeholder ?? ''}
									value={draft[field.key] ?? ''}
									oninput={(event) => (draft[field.key] = event.currentTarget.value)}
								/>
								{#if field.hint}<span class="hint">{field.hint}</span>{/if}
							</label>
						{/if}
					{/each}
				</fieldset>
			{/each}
		</div>
	{/if}

	{#if error}<p class="error">{error}</p>{/if}

	<div class="actions">
		{#if step > 0}
			<UiButton onclick={prev}>← Назад</UiButton>
		{/if}
		{#if step < 2}
			<UiButton variant="primary" onclick={next}>Далее →</UiButton>
		{:else}
			<UiButton variant="primary" onclick={create}>Создать проект</UiButton>
		{/if}
	</div>
</UiCard>

<style>
	.steps {
		list-style: none;
		margin: 0 0 var(--sp-4);
		padding: 0;
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.step-btn {
		display: inline-flex;
		align-items: center;
		gap: var(--sp-2);
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		border-radius: 999px;
		padding: var(--sp-1) var(--sp-3);
		font-size: var(--fs-sm);
		cursor: pointer;
	}

	.step.active .step-btn {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
		font-weight: 600;
	}

	.step.done .step-btn {
		border-color: var(--c-accent);
	}

	.num {
		width: 18px;
		height: 18px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--c-surface);
		font-size: 11px;
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
		gap: var(--sp-2);
	}

	.cards.two {
		grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
	}

	.pick {
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		text-align: left;
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		border-radius: var(--r-sm);
		padding: var(--sp-3);
		cursor: pointer;
	}

	.pick.active {
		border-color: var(--c-accent);
		box-shadow: inset 0 0 0 1px var(--c-accent);
	}

	.pick.card {
		padding: 0;
		flex-direction: row;
		align-items: flex-start;
		gap: var(--sp-1);
	}

	.pick-main {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		text-align: left;
		border: none;
		background: transparent;
		padding: var(--sp-3);
		cursor: pointer;
	}

	.icon {
		font-size: 20px;
	}

	.sum {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.row {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
		flex-wrap: wrap;
	}

	.row > :global(input) {
		flex: 1;
		min-width: 160px;
	}

	.module-row {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
		flex-wrap: wrap;
	}

	.path {
		font-family: var(--font-mono);
		font-size: var(--fs-xs);
		background: var(--c-surface-2);
		border-radius: var(--r-sm);
		padding: var(--sp-1) var(--sp-2);
	}

	.stack {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-3);
	}

	.chips {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.section {
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-3);
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	legend {
		font-size: var(--fs-sm);
		font-weight: 600;
		padding: 0 var(--sp-1);
	}

	.toggle-row {
		display: flex;
		gap: var(--sp-2);
		align-items: flex-start;
		cursor: pointer;
	}

	.toggle-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.hint {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.error {
		margin: var(--sp-3) 0 0;
		color: var(--c-over-text);
		font-size: var(--fs-sm);
	}

	.actions {
		display: flex;
		gap: var(--sp-2);
		margin-top: var(--sp-4);
		flex-wrap: wrap;
	}
</style>

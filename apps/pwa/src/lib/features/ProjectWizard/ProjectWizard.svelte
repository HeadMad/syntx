<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiInput from '$lib/ui/UiInput/index.js';
	import UiSelect from '$lib/ui/UiSelect/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import Chip from '$lib/ui/Chip/index.js';
	import UiHint from '$lib/ui/UiHint/index.js';
	import ChipSelect from '$lib/ui/ChipSelect/index.js';
	import {
		ARCHETYPES,
		WIZARD_STEPS,
		RULES,
		archetypeById,
		archetypeIcon,
		visibleSections,
		defaultDraft,
		newModule,
		resetStack
	} from '$lib/js/protocolAdapter/index.js';

	let { project = null, onSaved = null, onCancel = null, step = $bindable(0), headerStepper = false } = $props();

	function draftFromProject(p) {
		return {
			...defaultDraft(),
			name: p.name ?? '',
			format: p.format ?? 'single',
			rootName: p.rootName ?? 'syntx-toolkit',
			modules: (p.modules ?? []).map((module) => ({ ...module, stack: [...(module.stack ?? [])] })),
			atomicArch: p.atomicArch,
			rules: [...(p.rules ?? [])],
			memory: p.memory,
			github: p.github?.enabled ?? true,
			repoUrl: p.github?.repoUrl ?? '',
			branch: p.github?.branch ?? 'main',
			tokenPath: p.github?.tokenPath ?? '/tmp/.gh_token',
			pat: p.github?.pat ?? '',
			scenario: p.prompts?.scenario,
			task: p.prompts?.task ?? '',
			entry: p.prompts?.entry ?? '',
			startSkills: [...(p.prompts?.startSkills ?? [])],
			startRules: [...(p.prompts?.startRules ?? [])],
			modelId: p.prompts?.modelId,
			roleId: p.prompts?.roleId,
			modelSkills: [...(p.prompts?.modelSkills ?? [])]
		};
	}

	function cacheFromDraft(d) {
		const cache = {};
		for (const module of d.modules ?? []) {
			if (module.archetypeId) cache[module.archetypeId] = [...(module.stack ?? [])];
		}
		return cache;
	}

	let draft = $state(project ? draftFromProject(project) : defaultDraft());
	let error = $state('');
	const editing = $derived(Boolean(project));

	// Кэш стёков для каждого архетипа, чтобы при возврате к выбору сохранялось состояние технологий
	let stackCache = $state(project ? cacheFromDraft(draft) : {});

	const isMono = $derived(draft.format === 'mono');
	const sections = $derived(visibleSections(projectsStore.mode, draft));
	const ruleOptions = $derived(
		RULES.filter((pack) => !pack.always).map((pack) => ({ id: pack.id, label: pack.title.split(' — ')[0], title: pack.summary }))
	);

	const stepTitles = WIZARD_STEPS;

	function activeModule() {
		return draft.modules[0] ?? draft.modules[encodeURIComponent(0)];
	}

	function currentStack(module) {
		return module.stack ?? [];
	}

	function pickFormat(format) {
		draft.format = format;
	}

	function pickArchetype(module, archetypeId) {
		// Сохраняем текущий стэк в кэш перед переключением
		if (module.archetypeId) {
			stackCache[module.archetypeId] = [...module.stack];
		}
		module.archetypeId = archetypeId;
		// Если для этого архетипа уже есть закэшированный стэк, восстанавливаем его
		if (stackCache[archetypeId]) {
			module.stack = [...stackCache[archetypeId]];
		} else {
			const reset = resetStack(module, archetypeId);
			module.stack = reset.stack;
			module.lang = reset.lang;
			stackCache[archetypeId] = [...module.stack];
		}
		if (draft.format === 'single') draft.atomicArch = archetypeId !== 'custom';
	}

	function toggleTech(module, tech) {
		module.stack = module.stack.includes(tech) ? module.stack.filter((item) => item !== tech) : [...module.stack, tech];
		stackCache[module.archetypeId] = [...module.stack];
	}

	function addCustomTech(module) {
		const tech = module.customTech.trim();
		if (!tech) return;
		if (!module.stack.includes(tech)) module.stack = [...module.stack, tech];
		module.customTech = '';
		stackCache[module.archetypeId] = [...module.stack];
	}

	function addModule() {
		const index = draft.modules.length + 1;
		draft.modules = [...draft.modules, newModule('web-pwa', `apps/module-${index}`)];
	}

	function removeModule(id) {
		if (draft.modules.length <= 1) return;
		draft.modules = draft.modules.filter((item) => item.id !== id);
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
		if (project) {
			projectsStore.update(project.id, draft);
			onSaved?.();
			return;
		}
		const created = projectsStore.create(draft);
		draft = defaultDraft();
		step = 0;
		goto(`${base}/project/?id=${created.id}`);
	}
</script>

<div class="wizard-wrap">
	<UiCard>
		<!-- Лаконичный степпер -->
		<div class="stepper-head">
			{#if !headerStepper}
			<div class="dots">
				{#each [0, 1, 2] as s}
					<button
						type="button"
						class={step === s ? 'dot active' : step > s ? 'dot done' : 'dot'}
						onclick={() => (step = s)}
						aria-label="Шаг {s + 1}: {stepTitles[s]}"
						title="Шаг {s + 1}: {stepTitles[s]}"
						data-edit={step > s ? 'true' : undefined}
					>
						{#if step > s}
							<UiIcon name="check" size={14} />
						{:else}
							<span>{s + 1}</span>
						{/if}
					</button>
					{#if s < 2}
						<div class={step > s ? 'line done' : 'line'} aria-hidden="true"></div>
					{/if}
				{/each}
			</div>
			{/if}
			<div class="step-title-block">
				{#if !headerStepper}<span class="step-badge">Шаг {step + 1} из 3</span>{/if}
				<h2>{stepTitles[step]}</h2>
			</div>
		</div>

		<!-- Содержимое шагов -->
		<div class="step-content">
			{#if step === 0}
				<div class="block">
					<p class="desc">Выберите структуру репозитория под ваш проект. Для многомодульных систем и монорепозиториев доступна организация со вложенными пакетами.</p>
					<div class="format-grid">
						<button
							type="button"
							class={draft.format === 'single' ? 'format-card active' : 'format-card'}
							onclick={() => pickFormat('single')}
						>
							<div class="f-icon"><UiIcon name="folder" size={28} /></div>
							<div class="f-text">
								<strong>Простой проект</strong>
								<span>Одиночный репозиторий под одно приложение или сервис</span>
							</div>
							<div class="radio"><span class="bullet"></span></div>
						</button>
						<button
							type="button"
							class={draft.format === 'mono' ? 'format-card active' : 'format-card'}
							onclick={() => pickFormat('mono')}
						>
							<div class="f-icon"><UiIcon name="account_tree" size={28} /></div>
							<div class="f-text">
								<strong>Монорепозиторий</strong>
								<span>Несколько приложений и пакетов (apps/*, packages/*) в одном месте</span>
							</div>
							<div class="radio"><span class="bullet"></span></div>
						</button>
					</div>

					{#if isMono}
						<label class="field mono-root">
							<span class="label">Имя корня монорепозитория</span>
							<UiInput placeholder="syntx-toolkit" bind:value={draft.rootName} />
						</label>
						<div class="modules-block">
							<span class="label">Структура подмодулей</span>
							{#each draft.modules as module (module.id)}
								<div class="mod-row">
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
							<UiButton onclick={addModule}>
								<UiIcon name="add" size={16} /> Добавить модуль
							</UiButton>
						</div>
					{/if}
				</div>
			{:else if step === 1}
				<div class="block">
					<p class="desc">Выберите базовый архетип проекта. После выбора вы сможете точечно отредактировать стек технологий — состояние запоминается при переключении.</p>
					
					{#if isMono}
						{#each draft.modules as module (module.id)}
							<div class="mono-mod-step">
								<div class="mod-head">
									<code class="path">{module.path || 'module'}</code>
									<span class="muted">Настройте стек для этого модуля</span>
								</div>
								<div class="archetype-grid">
									{#each ARCHETYPES as archetype (archetype.id)}
										<button
											type="button"
											class={module.archetypeId === archetype.id ? 'arch-card active' : 'arch-card'}
											onclick={() => pickArchetype(module, archetype.id)}
										>
											<div class="arch-icon">
												<UiIcon name={archetypeIcon(archetype.id)} size={24} />
											</div>
											<div class="arch-info">
												<strong>{archetype.title}</strong>
												<span>{archetype.summary}</span>
											</div>
										</button>
									{/each}
								</div>

								<!-- Редактор стека с сохранением состояния -->
								<div class="stack-editor">
									<div class="stack-editor-head">
										<span class="label">Используемые технологии ({archetypeById(module.archetypeId)?.title})</span>
										<span class="cache-badge"><UiIcon name="history" size={14} /> стек зафиксирован</span>
									</div>
									<div class="chips">
										{#each [...(archetypeById(module.archetypeId)?.stack ?? []), ...module.stack.filter(t => !(archetypeById(module.archetypeId)?.stack ?? []).includes(t))] as tech (tech)}
											<Chip
												label={tech}
												active={module.stack.includes(tech)}
												onclick={() => toggleTech(module, tech)}
											/>
										{/each}
									</div>
									<div class="stack-custom-row">
										<div class="lang-toggle">
											<Chip label="JS" active={module.lang === 'JS'} onclick={() => (module.lang = 'JS')} />
											<Chip label="TS" active={module.lang === 'TS'} onclick={() => (module.lang = 'TS')} />
										</div>
										<div class="add-tech-input">
											<UiInput
												placeholder="Добавить свою технологию..."
												bind:value={module.customTech}
											/>
											<UiButton onclick={() => addCustomTech(module)}>Добавить</UiButton>
										</div>
									</div>
								</div>
							</div>
						{/each}
					{:else}
						{@const mod = draft.modules[0]}
						<div class="archetype-grid">
							{#each ARCHETYPES as archetype (archetype.id)}
								<button
									type="button"
									class={mod.archetypeId === archetype.id ? 'arch-card active' : 'arch-card'}
									onclick={() => pickArchetype(mod, archetype.id)}
								>
									<div class="arch-icon">
										<UiIcon name={archetypeIcon(archetype.id)} size={24} />
									</div>
									<div class="arch-info">
										<strong>{archetype.title}</strong>
										<span>{archetype.summary}</span>
									</div>
								</button>
							{/each}
						</div>

						<!-- Редактор стека с сохранением состояния -->
						<div class="stack-editor">
							<div class="stack-editor-head">
								<span class="label">Редактор стека: {archetypeById(mod.archetypeId)?.title}</span>
								<span class="cache-badge"><UiIcon name="history" size={14} /> память стэка активна</span>
							</div>
							<div class="chips">
								{#each [...(archetypeById(mod.archetypeId)?.stack ?? []), ...mod.stack.filter(t => !(archetypeById(mod.archetypeId)?.stack ?? []).includes(t))] as tech (tech)}
									<Chip
										label={tech}
										active={mod.stack.includes(tech)}
										onclick={() => toggleTech(mod, tech)}
									/>
								{/each}
							</div>
							<div class="stack-custom-row">
								<div class="lang-toggle">
									<Chip label="JS" active={mod.lang === 'JS'} onclick={() => (mod.lang = 'JS')} />
									<Chip label="TS" active={mod.lang === 'TS'} onclick={() => (mod.lang = 'TS')} />
								</div>
								<div class="add-tech-input">
									<UiInput
										placeholder="Добавить свою технологию..."
										bind:value={mod.customTech}
									/>
									<UiButton onclick={() => addCustomTech(mod)}>Добавить</UiButton>
								</div>
							</div>
						</div>
					{/if}
				</div>
			{:else}
				<div class="block">
					<p class="desc">Задайте название проекта и настройте дополнительные параметры архитектуры, второй памяти и интеграции с GitHub.</p>
					<label class="field main-name">
						<span class="label">Название проекта *</span>
						<UiInput placeholder="Например: ChatApp PWA" bind:value={draft.name} />
					</label>

					{#each sections as section (section.id)}
						<fieldset class="section-box">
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
											<span class="label-row">
												<strong>{field.label}</strong>
												{#if field.hint}<UiHint text={field.hint} />{/if}
											</span>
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
									<div class="field">
										<span class="label-row">
											<span class="label">{field.label}</span>
											{#if field.hint}<UiHint text={field.hint} />{/if}
										</span>
										<UiInput
											type={field.type === 'password' ? 'password' : field.type === 'url' ? 'url' : 'text'}
											placeholder={field.placeholder ?? ''}
											value={draft[field.key] ?? ''}
											oninput={(event) => (draft[field.key] = event.currentTarget.value)}
										/>
									</div>
								{/if}
							{/each}
						</fieldset>
					{/each}
				</div>
			{/if}
		</div>

		{#if error}
			<div class="error-box">
				<UiIcon name="error" size={18} />
				<span>{error}</span>
			</div>
		{/if}

		<!-- Навигация мастера -->
		<div class="wizard-actions">
			<div class="left-actions">
				{#if step > 0}
					<UiButton onclick={prev}>
						<UiIcon name="arrow_back" size={16} /> Назад
					</UiButton>
				{/if}
				{#if onCancel}
					<UiButton variant="ghost" onclick={onCancel}>Отмена</UiButton>
				{/if}
			</div>

			{#if step < 2}
				<UiButton variant="primary" onclick={next}>
					Далее <UiIcon name="arrow_forward" size={16} />
				</UiButton>
			{:else}
				<UiButton variant="primary" onclick={create}>
					{#if editing}
						<UiIcon name="save" size={16} /> Сохранить изменения
					{:else}
						<UiIcon name="rocket_launch" size={16} /> Создать проект
					{/if}
				</UiButton>
			{/if}
		</div>
	</UiCard>
</div>

<style>
	.wizard-wrap {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
	}

	.stepper-head {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		margin-bottom: var(--sp-5);
		border-bottom: 1px solid var(--c-border-subtle);
		padding-bottom: var(--sp-4);
	}

	.dots {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	.dot {
		width: 32px;
		height: 32px;
		border-radius: 50%;
		border: 1px solid var(--c-border);
		background: var(--c-surface-2);
		color: var(--c-muted);
		display: grid;
		place-items: center;
		font-size: var(--fs-xs);
		font-weight: 600;
		cursor: pointer;
		transition: all var(--dur-fast);
	}

	.dot.active {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
		box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
	}

	.dot.done {
		background: var(--c-surface-3);
		border-color: var(--c-accent);
		color: var(--c-accent);
	}

	.line {
		flex: 1;
		height: 2px;
		background: var(--c-border);
		max-width: 48px;
	}

	.line.done {
		background: var(--c-accent);
	}

	.step-title-block {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.step-badge {
		font-size: var(--fs-xs);
		color: var(--c-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		font-weight: 600;
	}

	h2 {
		margin: 0;
		font-size: var(--fs-xl);
		color: var(--c-text);
	}

	.desc {
		margin: 0 0 var(--sp-4);
		color: var(--c-muted);
		font-size: var(--fs-sm);
	}

	.block {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
	}

	.format-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: var(--sp-3);
	}

	.format-card {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
		text-align: left;
		cursor: pointer;
		transition: all var(--dur-fast);
	}

	.format-card:hover {
		border-color: var(--c-accent);
	}

	.format-card.active {
		border-color: var(--c-accent);
		background: var(--c-surface);
		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
	}

	.f-icon {
		width: 48px;
		height: 48px;
		border-radius: var(--r-sm);
		background: var(--c-surface-3);
		color: var(--c-accent);
		display: grid;
		place-items: center;
		flex: none;
	}

	.f-text {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.f-text strong {
		font-size: var(--fs-md);
		color: var(--c-text);
	}

	.f-text span {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.radio {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: 2px solid var(--c-border);
		display: grid;
		place-items: center;
		flex: none;
	}

	.format-card.active .radio {
		border-color: var(--c-accent);
	}

	.bullet {
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: var(--c-accent);
		display: none;
	}

	.format-card.active .bullet {
		display: block;
	}

	.archetype-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: var(--sp-3);
	}

	.arch-card {
		display: flex;
		align-items: flex-start;
		gap: var(--sp-3);
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-3);
		text-align: left;
		cursor: pointer;
		transition: all var(--dur-fast);
	}

	.arch-card:hover {
		border-color: var(--c-accent);
	}

	.arch-card.active {
		border-color: var(--c-accent);
		background: var(--c-surface);
		box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.2);
	}

	.arch-icon {
		width: 40px;
		height: 40px;
		border-radius: var(--r-sm);
		background: var(--c-surface-3);
		color: var(--c-accent);
		display: grid;
		place-items: center;
		flex: none;
	}

	.arch-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.arch-info strong {
		font-size: var(--fs-sm);
		color: var(--c-text);
	}

	.arch-info span {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.stack-editor {
		margin-top: var(--sp-4);
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.stack-editor-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		gap: var(--sp-2);
	}

	.cache-badge {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		font-size: 11px;
		color: var(--c-ok-text);
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: 999px;
		padding: 2px 8px;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: var(--sp-2);
	}

	.stack-custom-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
		margin-top: var(--sp-1);
	}

	.lang-toggle {
		display: flex;
		gap: var(--sp-1);
	}

	.add-tech-input {
		display: flex;
		gap: var(--sp-2);
		flex: 1;
		min-width: 240px;
	}

	.add-tech-input :global(input) {
		flex: 1;
	}

	.mono-root, .modules-block {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.mod-row {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
	}

	.mod-row :global(input) {
		flex: 1;
	}

	.mono-mod-step {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		border-bottom: 1px solid var(--c-border);
		padding-bottom: var(--sp-4);
		margin-bottom: var(--sp-4);
	}

	.mod-head {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
	}

	.path {
		font-family: var(--font-mono);
		background: var(--c-surface-3);
		padding: 2px 8px;
		border-radius: var(--r-sm);
		font-size: var(--fs-xs);
	}

	.main-name {
		margin-bottom: var(--sp-3);
	}

	.section-box {
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-4);
		margin-bottom: var(--sp-3);
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		background: var(--c-surface);
	}

	legend {
		font-size: var(--fs-sm);
		font-weight: 600;
		padding: 0 var(--sp-2);
		color: var(--c-accent);
	}

	.toggle-row {
		display: flex;
		gap: var(--sp-3);
		align-items: flex-start;
		cursor: pointer;
	}

	.toggle-text {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.label-row {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
		color: var(--c-text);
	}

	.hint {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.error-box {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		background: var(--c-warn-bg);
		border: 1px solid var(--c-warn-border);
		color: var(--c-warn-text);
		border-radius: var(--r-sm);
		padding: var(--sp-3);
		font-size: var(--fs-sm);
		margin-top: var(--sp-4);
	}

	.left-actions {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.wizard-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: var(--sp-5);
		padding-top: var(--sp-4);
		border-top: 1px solid var(--c-border-subtle);
	}

	@media (max-width: 760px) {
		.stack-custom-row {
			flex-direction: column;
			align-items: stretch;
		}
		.wizard-actions {
			flex-direction: column-reverse;
			gap: var(--sp-2);
		}
		.wizard-actions :global(button) {
			width: 100%;
		}
	}
</style>

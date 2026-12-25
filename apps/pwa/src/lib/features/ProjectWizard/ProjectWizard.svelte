<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiInput from '$lib/ui/UiInput/index.js';
	import UiTextarea from '$lib/ui/UiTextarea/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import {
		ARCHETYPES,
		WIZARD_STEPS,
		RULES,
		archetypeIcon,
		newModule,
		resetStack
	} from '$lib/js/protocolAdapter/index.js';

	let { project = null, onSaved = null, onCancel = null, step = $bindable(0), headerStepper = false } = $props();

	const TOTAL = WIZARD_STEPS.length;

	const ATOMIC_LAYERS = [
		{ id: 'routes', title: 'routes', desc: 'тонкие страницы: собирают экран из widgets и features' },
		{ id: 'widgets', title: 'widgets', desc: 'крупные блоки интерфейса: шапка, раскладка, секции' },
		{ id: 'features', title: 'features', desc: 'сценарии пользователя: мастер, список проектов' },
		{ id: 'ui', title: 'ui', desc: 'атомарные компоненты: кнопки, поля, иконки' },
		{ id: 'state', title: 'state', desc: 'сторы на рунах (.svelte.js) с персистом через слой js' },
		{ id: 'js', title: 'js', desc: 'чистые функции и данные без Svelte и DOM' }
	];

	const AGENT_FILES = [
		{ title: '.ai/STATE.md', desc: 'состояние работы: что сделано, изменённые файлы, следующий шаг' },
		{ title: '.ai/MAP.md', desc: 'карта модулей проекта (генерируется ai-sync)' },
		{ title: '.ai/ai-sync.js', desc: 'скрипт синхронизации карты модулей' },
		{ title: 'CLAUDE.md', desc: 'контракт и правила для агента' }
	];

	function draftFromProject(p) {
		return {
			name: p.name ?? '',
			description: p.description ?? '',
			format: p.format ?? 'single',
			rootName: p.rootName ?? 'syntx-toolkit',
			modules: (p.modules ?? []).map((module) => ({
				...module,
				stack: [...(module.stack ?? [])],
				customTechs: [...(module.customTechs ?? [])]
			})),
			atomicArch: p.atomicArch ?? true,
			rules: [...(p.rules ?? [])],
			memory: p.memory ?? true,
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

	function defaultDraft() {
		const mod = newModule('web-pwa');
		return {
			name: '',
			description: '',
			format: 'single',
			rootName: 'syntx-toolkit',
			modules: [mod],
			atomicArch: true,
			rules: ['styles', 'state', 'js'],
			memory: true,
			github: true,
			repoUrl: '',
			branch: 'main',
			tokenPath: '/tmp/.gh_token',
			pat: ''
		};
	}

	let draft = $state(project ? draftFromProject(project) : defaultDraft());
	let error = $state('');
	const editing = $derived(Boolean(project));
	const isMono = $derived(draft.format === 'mono');

	let stackCache = $state(project ? cacheFromDraft(draft) : {});

	const ruleOptions = $derived(RULES.filter((pack) => !pack.always));
	const BASE_ARCHETYPES = ARCHETYPES.filter((item) => item.id !== 'custom');
	const CUSTOM_ARCHETYPE = ARCHETYPES.find((item) => item.id === 'custom') ?? null;
	const activeModule = $derived(draft.modules[0]);
	const modulesList = $derived(isMono ? draft.modules : [activeModule]);

	function pickFormat(format) {
		draft.format = format;
	}

	function archetypesFor(module) {
		return module.archetypeId === 'custom' && CUSTOM_ARCHETYPE
			? [...BASE_ARCHETYPES, { ...CUSTOM_ARCHETYPE, title: 'Свой тип проекта' }]
			: BASE_ARCHETYPES;
	}

	function addOwnArchetype(module) {
		if (module.archetypeId === 'custom') return;
		pickArchetype(module, 'custom');
	}

	function pickArchetype(module, archetypeId) {
		if (module.archetypeId) stackCache[module.archetypeId] = [...module.stack];
		module.archetypeId = archetypeId;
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
		const tech = (module.customTech ?? '').trim();
		if (!tech) return;
		module.customTechs = [...new Set([...(module.customTechs ?? []), tech])];
		if (!module.stack.includes(tech)) module.stack = [...module.stack, tech];
		module.customTech = '';
		stackCache[module.archetypeId] = [...module.stack];
	}

	function removeCustomTech(module, tech) {
		module.customTechs = (module.customTechs ?? []).filter((item) => item !== tech);
		module.stack = module.stack.filter((item) => item !== tech);
		stackCache[module.archetypeId] = [...module.stack];
	}

	function toggleRule(id) {
		draft.rules = draft.rules.includes(id) ? draft.rules.filter((item) => item !== id) : [...draft.rules, id];
	}

	function addModule() {
		const index = draft.modules.length + 1;
		draft.modules = [...draft.modules, newModule('web-pwa', `apps/module-${index}`)];
	}

	function removeModule(id) {
		if (draft.modules.length <= 1) return;
		draft.modules = draft.modules.filter((item) => item.id !== id);
	}

	function techOptions(module) {
		const archetype = ARCHETYPES.find((item) => item.id === module.archetypeId);
		const base = archetype?.stack ?? [];
		const custom = module.customTechs ?? [];
		const extra = (module.stack ?? []).filter((tech) => !base.includes(tech) && !custom.includes(tech));
		return [...base, ...custom, ...extra];
	}

	function next() {
		error = '';
		if (step === 1) {
			if (!draft.name.trim()) {
				error = 'Укажите название проекта';
				return;
			}
		}
		step = Math.min(TOTAL - 1, step + 1);
	}

	function prev() {
		error = '';
		step = Math.max(0, step - 1);
	}

	function create() {
		error = '';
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
	{#if step === 0}
		<UiCard title="Формат репозитория">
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
		</UiCard>
	{:else if step === 1}
		<UiCard title="Название и описание">
			<div class="block">
				<label class="field">
					<span class="label">Название проекта</span>
					<UiInput placeholder="Например: syntx-toolkit" bind:value={draft.name} />
				</label>
				<label class="field">
					<span class="label">Краткое описание</span>
					<UiTextarea
						rows={3}
						placeholder="Одно предложение: что это за проект"
						bind:value={draft.description}
					/>
				</label>
			</div>
		</UiCard>

		{#if isMono}
			<UiCard title="Монорепозиторий">
				<div class="block">
					<div class="list-block">
						<span class="label">Структура подмодулей</span>
						{#each draft.modules as module (module.id)}
							<div class="mod-row">
								<UiInput placeholder="apps/pwa или packages/protocol" bind:value={module.path} />
								<UiButton variant="ghost" disabled={draft.modules.length <= 1} onclick={() => removeModule(module.id)}>
									<UiIcon name="delete" size={18} />
								</UiButton>
							</div>
						{/each}
						<UiButton variant="ghost" onclick={addModule}>
							<UiIcon name="add" size={16} /> Добавить приложение
						</UiButton>
					</div>
				</div>
			</UiCard>
		{/if}

		<UiCard title="Привязка репозитория">
			{#snippet leading()}
				<input type="checkbox" bind:checked={draft.github} title="Работа через GitHub" />
			{/snippet}

			<div class="block">
				{#if draft.github}
					<label class="field">
						<span class="label">URL репозитория</span>
						<UiInput placeholder="https://github.com/owner/repo" bind:value={draft.repoUrl} />
					</label>
					<label class="field">
						<span class="label">Ветка</span>
						<UiInput placeholder="main" bind:value={draft.branch} />
					</label>
					<label class="field">
						<span class="label">GitHub PAT</span>
						<UiInput type="password" placeholder="github_pat_…" bind:value={draft.pat} />
						<span class="hint-text">Хранится только в этом браузере и не уходит на серверы</span>
					</label>
					<label class="field">
						<span class="label">Путь к токену в песочнице</span>
						<UiInput placeholder="/tmp/.gh_token" bind:value={draft.tokenPath} />
					</label>
				{/if}
			</div>
		</UiCard>
	{:else if step === 2}
		{#each modulesList as module (module.id)}
			<UiCard
				title={isMono ? module.path || 'Модуль' : 'Тип проекта'}
			>
				<div class="acc">
					{#each archetypesFor(module) as archetype (archetype.id)}
						<div class={module.archetypeId === archetype.id ? 'acc-item open' : 'acc-item'}>
							<button
								type="button"
								class={module.archetypeId === archetype.id ? 'acc-head active' : 'acc-head'}
								onclick={() => pickArchetype(module, archetype.id)}
								aria-expanded={module.archetypeId === archetype.id}
							>
								<span class="radio"><span class="bullet"></span></span>
								<span class="option-title">{archetype.title}</span>
								<UiIcon name={archetypeIcon(archetype.id)} size={18} />
								<UiIcon name={module.archetypeId === archetype.id ? 'expand_less' : 'expand_more'} size={18} />
							</button>

							{#if module.archetypeId === archetype.id}
								<div class="acc-body">
									<div class="tech-list">
										{#each techOptions(module) as tech (tech)}
											<div class="tech-row">
												<label class="tech-check">
													<input
														type="checkbox"
														checked={module.stack.includes(tech)}
														onchange={() => toggleTech(module, tech)}
													/>
													<span>{tech}</span>
												</label>
												{#if (module.customTechs ?? []).includes(tech)}
													<UiButton
														variant="icon-plain"
														title="Удалить технологию"
														onclick={() => removeCustomTech(module, tech)}
													>
														<UiIcon name="delete" size={16} />
													</UiButton>
												{/if}
											</div>
										{/each}
									</div>
									<div class="add-tech">
										<UiInput placeholder="Своя технология…" bind:value={module.customTech} />
										<UiButton onclick={() => addCustomTech(module)}>Добавить</UiButton>
									</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
				{#if module.archetypeId !== 'custom'}
					<button type="button" class="add-own" onclick={() => addOwnArchetype(module)}>
						<UiIcon name="add" size={16} /> Добавить свой
					</button>
				{/if}
			</UiCard>
		{/each}
	{:else if step === 3}
		<UiCard title="Архитектура">
			<label class="check-row">
				<input type="checkbox" bind:checked={draft.atomicArch} />
				<span>Использовать HeadMad/atomic-architecture</span>
			</label>
		</UiCard>

		{#if draft.atomicArch}
			<UiCard
				title="Слои архитектуры"
				hint="Импорты только вниз: routes → widgets → features → ui → state → js"
			>
				<div class="info-list">
					{#each ATOMIC_LAYERS as layer (layer.id)}
						<div class="info-row">
							<code class="path">{layer.title}</code>
							<span class="info-desc">{layer.desc}</span>
						</div>
					{/each}
				</div>
			</UiCard>

			<UiCard title="Пакеты правил" hint="core подключается всегда, остальные — по необходимости">
				<div class="option-list">
					{#each ruleOptions as pack (pack.id)}
						<label class="option-row check">
							<input
								type="checkbox"
								checked={draft.rules.includes(pack.id)}
								onchange={() => toggleRule(pack.id)}
							/>
							<span class="option-title">{pack.title.split(' — ')[0]}</span>
						</label>
					{/each}
				</div>
			</UiCard>
		{/if}
	{:else}
		<UiCard title="Вторая память">
			<label class="check-row">
				<input type="checkbox" bind:checked={draft.memory} />
				<span>Вторая память (.ai/) — STATE.md + MAP.md + ai-sync.js</span>
			</label>
		</UiCard>

		{#if draft.memory}
			<UiCard title="Файлы агента">
				<div class="info-list">
					{#each AGENT_FILES as file (file.title)}
						<div class="info-row">
							<code class="path">{file.title}</code>
							<span class="info-desc">{file.desc}</span>
						</div>
					{/each}
				</div>
			</UiCard>
		{/if}
	{/if}
</div>

<div class="wizard-bar">
	<div class="bar-inner">
		{#if error}
			<div class="error-box" role="alert">
				<UiIcon name="error" size={18} />
				<span>{error}</span>
			</div>
		{/if}
		<div class="nav-row">
			<div class="nav-back">
				<UiButton disabled={step === 0} onclick={prev}>
					<UiIcon name="arrow_back" size={16} /> Назад
				</UiButton>
			</div>
			<div class="nav-next">
				{#if step < TOTAL - 1}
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
		</div>
	</div>
</div>

<style>
	.wizard-wrap {
		display: flex;
		flex-direction: column;
		gap: var(--sp-4);
		padding-bottom: 104px;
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
	}

	.format-card:hover {
		border-color: var(--c-accent);
	}

	.format-card.active {
		border-color: var(--c-accent);
		background: var(--c-surface);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--c-accent) 20%, transparent);
	}

	.f-icon {
		width: 44px;
		height: 44px;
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
		width: 18px;
		height: 18px;
		border-radius: 50%;
		border: 2px solid var(--c-border);
		display: grid;
		place-items: center;
		flex: none;
	}

	.active .radio {
		border-color: var(--c-accent);
	}

	.bullet {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--c-accent);
		display: none;
	}

	.active .bullet {
		display: block;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.two-col {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: var(--sp-3);
	}

	.list-block {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
		color: var(--c-text);
	}

	.hint-text {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.check-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		font-size: var(--fs-sm);
		color: var(--c-text);
		cursor: pointer;
	}

	.check-row input {
		width: 16px;
		height: 16px;
		accent-color: var(--c-accent);
		flex: none;
	}

	.acc {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		background: var(--c-surface);
		overflow: hidden;
	}

	.acc-item {
		border-bottom: 1px solid var(--c-border-subtle);
	}

	.acc-item:last-child {
		border-bottom: none;
	}

	.acc-head {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		width: 100%;
		padding: var(--sp-3) var(--sp-4);
		border: none;
		background: transparent;
		text-align: left;
		cursor: pointer;
		color: var(--c-text);
		font-size: var(--fs-sm);
	}

	.acc-head:hover {
		background: var(--c-surface-2);
	}

	.acc-head.active {
		font-weight: 600;
		color: var(--c-text);
		background: var(--c-surface-2);
	}

	.acc-item.open {
		background: var(--c-surface-2);
	}

	.acc-body {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		margin: 0 var(--sp-3) var(--sp-3);
		padding: var(--sp-3);
		background: var(--c-surface);
		border: 1px solid var(--c-border-subtle);
		border-radius: var(--r-sm);
	}

	.add-own {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		align-self: flex-start;
		margin-top: var(--sp-3);
		padding: 0;
		background: transparent;
		border: none;
		color: var(--c-accent);
		font-size: var(--fs-sm);
		font-weight: 500;
		cursor: pointer;
	}

	.add-own:hover {
		text-decoration: underline;
	}

	.tech-list {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.tech-row {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
	}

	.tech-check {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		flex: 1;
		min-width: 0;
		font-size: var(--fs-sm);
		cursor: pointer;
	}

	.tech-check input {
		width: 16px;
		height: 16px;
		accent-color: var(--c-accent);
		flex: none;
	}

	.option-list {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		background: var(--c-surface);
		overflow: hidden;
	}

	.option-row {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		width: 100%;
		padding: var(--sp-3) var(--sp-4);
		border: none;
		border-bottom: 1px solid var(--c-border-subtle);
		background: transparent;
		text-align: left;
		cursor: pointer;
		color: var(--c-text);
		font-size: var(--fs-sm);
	}

	.option-row:last-child {
		border-bottom: none;
	}

	.option-row:hover {
		background: var(--c-surface-2);
	}

	.option-row.active {
		background: var(--c-surface-2);
		color: var(--c-accent);
		font-weight: 600;
	}

	.option-row.check {
		justify-content: flex-start;
	}

	.option-row input[type='checkbox'] {
		width: 16px;
		height: 16px;
		accent-color: var(--c-accent);
		flex: none;
	}

	.option-title {
		flex: 1;
	}

	.mod-row {
		display: flex;
		gap: var(--sp-2);
		align-items: center;
	}

	.mod-row :global(input) {
		flex: 1;
	}

	.add-tech {
		display: flex;
		gap: var(--sp-2);
	}

	.add-tech :global(input) {
		flex: 1;
	}

	.info-list {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		background: var(--c-surface);
		overflow: hidden;
	}

	.info-row {
		display: flex;
		align-items: baseline;
		gap: var(--sp-3);
		padding: var(--sp-3) var(--sp-4);
		border-bottom: 1px solid var(--c-border-subtle);
		font-size: var(--fs-sm);
	}

	.info-row:last-child {
		border-bottom: none;
	}

	.path {
		font-family: var(--font-mono);
		background: var(--c-surface-3);
		padding: 2px 8px;
		border-radius: var(--r-sm);
		font-size: var(--fs-xs);
		flex: none;
	}

	.info-desc {
		color: var(--c-muted);
		font-size: var(--fs-xs);
	}

	.error-box {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		background: var(--c-warn-bg);
		border: 1px solid var(--c-warn-border);
		color: var(--c-warn-text);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		font-size: var(--fs-sm);
	}

	.wizard-bar {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		background: var(--c-surface);
		border-top: 1px solid var(--c-border);
		box-shadow: 0 -4px 12px rgb(0 0 0 / 0.06);
		padding: var(--sp-3) var(--sp-5) calc(var(--sp-3) + env(safe-area-inset-bottom, 0px));
	}

	.bar-inner {
		max-width: 1560px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.nav-row {
		display: flex;
		align-items: stretch;
		gap: var(--sp-2);
	}

	.nav-back {
		flex: 0 0 30%;
		max-width: 30%;
		display: flex;
	}

	.nav-next {
		flex: 1 1 auto;
		display: flex;
	}

	.nav-back :global(button),
	.nav-next :global(button) {
		width: 100%;
		justify-content: center;
		padding-top: 10px;
		padding-bottom: 10px;
	}

	@media (max-width: 760px) {
		.wizard-bar {
			padding-left: var(--sp-3);
			padding-right: var(--sp-3);
		}

		.info-row {
			flex-direction: column;
			gap: var(--sp-1);
		}
	}
</style>

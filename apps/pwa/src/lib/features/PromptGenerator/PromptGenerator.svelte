<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import { customConfigsStore } from '$lib/state/customConfigsStore/index.js';
	import { newId } from '$lib/js/idGen/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiInput from '$lib/ui/UiInput/index.js';
	import UiTextarea from '$lib/ui/UiTextarea/index.js';
	import UiSelect from '$lib/ui/UiSelect/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';
	import ChipSelect from '$lib/ui/ChipSelect/index.js';
	import CharCounter from '$lib/ui/CharCounter/index.js';
	import CopyCard from '$lib/ui/CopyCard/index.js';
	import {
		SCENARIO_LIST,
		MODELS,
		RULES,
		allRoles,
		allSkills,
		composeStart,
		composeCommon,
		composeModel,
		composeReauth,
		limitInfo,
		syntxHint
	} from '$lib/js/protocolAdapter/index.js';

	let selected = $state(null);
	let adding = $state(false);
	let newTitle = $state('');
	let newText = $state('');
	let showRoleForm = $state(false);
	let newRoleTitle = $state('');
	let newRoleDirective = $state('');
	let showSkillForm = $state(false);
	let newSkillName = $state('');
	let newSkillDesc = $state('');
	let newSkillTrigger = $state('');

	const project = $derived(projectsStore.active);
	const prompts = $derived(project?.prompts ?? {});
	const customPrompts = $derived(prompts.custom ?? []);
	const reauthSnippet = $derived(project ? composeReauth(project) : '');

	const items = $derived([
		{
			id: 'start',
			title: 'Стартовый промпт',
			desc: 'Сценарий, задача, точка входа, навыки и правила',
			icon: 'rocket_launch'
		},
		{
			id: 'common',
			title: 'Системный (Общий)',
			desc: 'Автосборка: стек, слои, .ai/, токен и запреты',
			icon: 'settings'
		},
		{
			id: 'model',
			title: 'Системный (Для модели)',
			desc: 'Модель, роль и активные навыки',
			icon: 'smart_toy'
		},
		...(project?.github?.enabled
			? [
					{
						id: 'reauth',
						title: 'Восстановить доступ к репо',
						desc: 'Re-auth: репозиторий и PAT для песочницы',
						icon: 'key'
					}
				]
			: []),
		...customPrompts.map((item) => ({
			id: item.id,
			title: item.title,
			desc: 'Свой промпт',
			icon: 'notes'
		}))
	]);

	const current = $derived(items.find((item) => item.id === selected) ?? null);
	const custom = $derived(customPrompts.find((item) => item.id === selected) ?? null);

	const skillOptions = $derived(
		allSkills(customConfigsStore.skills).map((skill) => ({
			id: skill.id,
			label: skill.name,
			title: skill.shortDesc
		}))
	);
	const roleOptions = $derived(allRoles(customConfigsStore.roles).map((role) => ({ value: role.id, label: role.title })));
	const modelOptions = $derived(MODELS.map((model) => ({ value: model.id, label: model.name })));
	const ruleOptions = $derived(
		RULES.filter((pack) => !pack.always).map((pack) => ({
			id: pack.id,
			label: pack.title.split(' — ')[0],
			title: pack.summary
		}))
	);
	const scenarioOptions = $derived(SCENARIO_LIST.map((item) => ({ value: item.id, label: item.title })));

	const startText = $derived(project ? composeStart(project, customConfigsStore.skills) : '');
	const commonText = $derived(project ? composeCommon(project, customConfigsStore.skills) : '');
	const modelText = $derived(project ? composeModel(project, customConfigsStore.roles, customConfigsStore.skills) : '');
	const commonInfo = $derived(limitInfo(commonText));
	const modelInfo = $derived(limitInfo(modelText));

	function patch(p) {
		if (project) projectsStore.patchPrompts(project.id, p);
	}

	function open(id) {
		adding = false;
		selected = id;
	}

	function backToList() {
		selected = null;
	}

	function addPrompt() {
		const title = newTitle.trim() || 'Новый промпт';
		const item = { id: newId('prp'), title, text: newText };
		patch({ custom: [...customPrompts, item] });
		newTitle = '';
		newText = '';
		adding = false;
		selected = item.id;
	}

	function patchCustom(id, fields) {
		patch({ custom: customPrompts.map((item) => (item.id === id ? { ...item, ...fields } : item)) });
	}

	function removeCustom(id) {
		if (!confirm('Удалить этот промпт?')) return;
		patch({ custom: customPrompts.filter((item) => item.id !== id) });
		if (selected === id) selected = null;
	}

	function addRole() {
		const role = customConfigsStore.addRole({ title: newRoleTitle, directive: newRoleDirective });
		if (!role) {
			projectsStore.flash('Нужны название и директива роли');
			return;
		}
		patch({ roleId: role.id });
		newRoleTitle = '';
		newRoleDirective = '';
		showRoleForm = false;
		projectsStore.flash(`Роль «${role.title}» добавлена`);
	}

	function addSkill() {
		const skill = customConfigsStore.addSkill({ name: newSkillName, shortDesc: newSkillDesc, trigger: newSkillTrigger });
		if (!skill) {
			projectsStore.flash('Нужны название и описание навыка');
			return;
		}
		patch({ modelSkills: [...(prompts.modelSkills ?? []), skill.id] });
		newSkillName = '';
		newSkillDesc = '';
		newSkillTrigger = '';
		showSkillForm = false;
		projectsStore.flash(`Навык «${skill.name}» добавлен`);
	}
</script>

{#if !project}
	<UiCard title="Проект не найден">
		<p class="muted">Выбери проект в списке или создай новый в мастере.</p>
		<UiButton variant="primary" onclick={() => goto(`${base}/`)}>К проектам</UiButton>
	</UiCard>
{:else if !current}
	<UiCard title="Промпты проекта" subtitle="Выберите промпт из списка, чтобы открыть его">
		{#snippet actions()}
			<UiButton
				variant="icon-plain"
				title={adding ? 'Закрыть форму' : 'Добавить промпт'}
				onclick={() => (adding = !adding)}
			>
				<UiIcon name={adding ? 'close' : 'add'} size={20} />
			</UiButton>
		{/snippet}

		{#if adding}
			<div class="add-form">
				<label class="field">
					<span class="label">Название</span>
					<UiInput placeholder="Например: Промпт для рефакторинга" bind:value={newTitle} />
				</label>
				<label class="field">
					<span class="label">Текст промпта</span>
					<UiTextarea rows={8} placeholder="Введите текст промпта…" bind:value={newText} />
				</label>
				<div class="row">
					<UiButton variant="primary" onclick={addPrompt}>
						<UiIcon name="add" size={16} /> Добавить промпт
					</UiButton>
					<UiButton onclick={() => (adding = false)}>Отмена</UiButton>
				</div>
			</div>
		{/if}

		<div class="plist">
			{#each items as item (item.id)}
				<button type="button" class="prow" onclick={() => open(item.id)}>
					<span class="prow-icon"><UiIcon name={item.icon} size={20} /></span>
					<span class="prow-text">
						<strong>{item.title}</strong>
						<span>{item.desc}</span>
					</span>
					<UiIcon name="chevron_right" size={20} />
				</button>
			{/each}
		</div>
	</UiCard>
{:else}
	<div class="detail-head">
		<UiButton onclick={backToList}>
			<UiIcon name="arrow_back" size={16} /> К списку промптов
		</UiButton>
		<span class="detail-title">{current.title}</span>
	</div>

	{#if selected === 'start'}
		<div class="grid">
			<UiCard title="Стартовый промпт" subtitle="Сценарий, задача, точка входа, навыки и правила">
				<div class="form">
					<label class="field">
						<span class="label">Сценарий</span>
						<UiSelect
							options={scenarioOptions}
							value={prompts.scenario}
							onchange={(value) => patch({ scenario: value })}
						/>
					</label>
					<label class="field">
						<span class="label">Описание задачи</span>
						<UiTextarea
							rows={4}
							placeholder="Что нужно сделать: 2–4 предложения"
							value={prompts.task}
							oninput={(event) => patch({ task: event.currentTarget.value })}
						/>
					</label>
					<label class="field">
						<span class="label">Точка входа</span>
						<UiInput
							placeholder="apps/pwa/src/lib/features/PromptGenerator"
							value={prompts.entry}
							oninput={(event) => patch({ entry: event.currentTarget.value })}
						/>
					</label>
					<ChipSelect
						label="Навыки"
						hint="Подключаются в промпт строкой «что делает + когда»"
						options={skillOptions}
						value={prompts.startSkills ?? []}
						onchange={(value) => patch({ startSkills: value })}
					/>
					<ChipSelect
						label="Пакеты правил"
						hint="core подключается всегда при включённой архитектуре"
						options={ruleOptions}
						value={prompts.startRules ?? []}
						onchange={(value) => patch({ startRules: value })}
					/>
				</div>
			</UiCard>

			<CopyCard
				title="Готовый стартовый промпт"
				hint={syntxHint(prompts.modelId)}
				text={startText}
				copyLabel="Скопировать промпт"
			/>
		</div>
	{:else if selected === 'common'}
		<div class="grid">
			<UiCard title="Системный (Общий)" subtitle="Автосборка: стек, слои, .ai/, токен и запреты">
				<ul class="facts">
					<li>Формат: {project.format === 'mono' ? `монорепозиторий ${project.rootName}` : 'одиночный проект'}</li>
					<li>Архитектура: {project.atomicArch ? 'HeadMad/atomic-architecture' : 'выключена'}</li>
					<li>Пакеты правил: {project.rules?.length ? project.rules.join(', ') : '—'}</li>
					<li>Вторая память: {project.memory ? '.ai/STATE.md + .ai/MAP.md + ai-sync' : 'выключена'}</li>
					<li>Токен: {project.github?.enabled ? project.github.tokenPath : 'GitHub выключен'}</li>
				</ul>
				<UiButton variant="primary" onclick={() => projectsStore.patchProject(project.id, { memory: !project.memory })}>
					{project.memory ? 'Выключить .ai/' : 'Включить .ai/'}
				</UiButton>
			</UiCard>

			<CopyCard
				title="Готовый системный (общий) промпт"
				text={commonText}
				copyLabel="Скопировать промпт"
			>
				<CharCounter count={commonInfo.count} limit={commonInfo.limit} warnAt={commonInfo.warnAt} hint={commonInfo.hint} />
			</CopyCard>
		</div>
	{:else if selected === 'model'}
		<div class="grid">
			<UiCard title="Системный (Для модели)" subtitle="Модель, роль и активные навыки">
				<div class="form">
					<label class="field">
						<span class="label">Модель Syntx AI</span>
						<UiSelect options={modelOptions} value={prompts.modelId} onchange={(value) => patch({ modelId: value })} />
					</label>
					<label class="field">
						<span class="label">Роль</span>
						<UiSelect options={roleOptions} value={prompts.roleId} onchange={(value) => patch({ roleId: value })} />
					</label>
					{#if showRoleForm}
						<div class="subform">
							<UiInput placeholder="Название роли" bind:value={newRoleTitle} />
							<UiTextarea rows={3} placeholder="Директива роли: кто ты и как работаешь" bind:value={newRoleDirective} />
							<div class="row">
								<UiButton variant="primary" onclick={addRole}>Сохранить роль</UiButton>
								<UiButton onclick={() => (showRoleForm = false)}>Отмена</UiButton>
							</div>
						</div>
					{:else}
						<UiButton onclick={() => (showRoleForm = true)}>+ Своя роль</UiButton>
					{/if}

					<ChipSelect
						label="Активные навыки"
						options={skillOptions}
						value={prompts.modelSkills ?? []}
						onchange={(value) => patch({ modelSkills: value })}
					/>

					{#if showSkillForm}
						<div class="subform">
							<UiInput placeholder="Название навыка" bind:value={newSkillName} />
							<UiInput placeholder="Краткое описание (shortDesc)" bind:value={newSkillDesc} />
							<UiInput placeholder="Когда срабатывает (trigger)" bind:value={newSkillTrigger} />
							<div class="row">
								<UiButton variant="primary" onclick={addSkill}>Сохранить навык</UiButton>
								<UiButton onclick={() => (showSkillForm = false)}>Отмена</UiButton>
							</div>
						</div>
					{:else}
						<UiButton onclick={() => (showSkillForm = true)}>+ Свой навык</UiButton>
					{/if}
				</div>
			</UiCard>

			<CopyCard
				title="Готовый системный промпт для модели"
				text={modelText}
				copyLabel="Скопировать промпт"
			>
				<CharCounter count={modelInfo.count} limit={modelInfo.limit} warnAt={modelInfo.warnAt} hint={modelInfo.hint} />
			</CopyCard>
		</div>
	{:else if selected === 'reauth'}
		<CopyCard
			title="Восстановить доступ к репо (Re-auth)"
			hint="Нужны только репозиторий и PAT. Сохрани их вне репозитория — например в ~/.syntx/auth.env (или .env из .gitignore): эти данные не коммитятся и не пушатся в репо. Дальше бери их из файла."
			text={reauthSnippet}
			copyLabel="Скопировать доступ для песочницы"
		/>
	{:else if custom}
		<div class="grid">
			<UiCard title="Свой промпт" subtitle="Название и текст сохраняются в проекте">
				<div class="form">
					<label class="field">
						<span class="label">Название</span>
						<UiInput
							value={custom.title}
							oninput={(event) => patchCustom(custom.id, { title: event.currentTarget.value })}
						/>
					</label>
					<label class="field">
						<span class="label">Текст промпта</span>
						<UiTextarea
							rows={12}
							value={custom.text}
							oninput={(event) => patchCustom(custom.id, { text: event.currentTarget.value })}
						/>
					</label>
					<div class="row">
						<UiButton variant="danger" onclick={() => removeCustom(custom.id)}>
							<UiIcon name="delete" size={16} /> Удалить промпт
						</UiButton>
					</div>
				</div>
			</UiCard>

			<CopyCard title="Готовый промпт" text={custom.text} copyLabel="Скопировать промпт" />
		</div>
	{/if}
{/if}

<style>
	.add-form {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-md);
		padding: var(--sp-3);
		margin-bottom: var(--sp-3);
	}

	.plist {
		display: flex;
		flex-direction: column;
		border: 1px solid var(--c-border);
		border-radius: var(--r-md);
		background: var(--c-surface);
		overflow: hidden;
	}

	.prow {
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
	}

	.prow:last-child {
		border-bottom: none;
	}

	.prow:hover {
		background: var(--c-surface-2);
	}

	.prow-icon {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: var(--r-sm);
		background: var(--c-surface-2);
		color: var(--c-accent);
		flex: none;
	}

	.prow-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.prow-text strong {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.prow-text span {
		font-size: var(--fs-xs);
		color: var(--c-muted);
	}

	.detail-head {
		display: flex;
		align-items: center;
		gap: var(--sp-3);
		flex-wrap: wrap;
	}

	.detail-title {
		font-size: var(--fs-lg);
		font-weight: 600;
	}

	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
		gap: var(--sp-4);
		align-items: start;
	}

	.form {
		display: flex;
		flex-direction: column;
		gap: var(--sp-3);
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
	}

	.label {
		font-size: var(--fs-sm);
		font-weight: 600;
	}

	.subform {
		display: flex;
		flex-direction: column;
		gap: var(--sp-2);
		border: 1px dashed var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-3);
	}

	.row {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
	}

	.facts {
		margin: 0 0 var(--sp-3);
		padding-left: 18px;
		display: flex;
		flex-direction: column;
		gap: var(--sp-1);
		font-size: var(--fs-sm);
	}

	.muted {
		margin: 0 0 var(--sp-3);
		color: var(--c-muted);
	}

	@media (max-width: 1020px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>

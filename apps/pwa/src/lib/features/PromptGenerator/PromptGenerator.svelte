<script>
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { projectsStore } from '$lib/state/projectsStore/index.js';
	import { customConfigsStore } from '$lib/state/customConfigsStore/index.js';
	import UiCard from '$lib/ui/UiCard/index.js';
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiInput from '$lib/ui/UiInput/index.js';
	import UiTextarea from '$lib/ui/UiTextarea/index.js';
	import UiSelect from '$lib/ui/UiSelect/index.js';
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
		limitInfo,
		syntxHint
	} from '$lib/js/protocolAdapter/index.js';

	let tab = $state('start');
	let showRoleForm = $state(false);
	let newRoleTitle = $state('');
	let newRoleDirective = $state('');
	let showSkillForm = $state(false);
	let newSkillName = $state('');
	let newSkillDesc = $state('');
	let newSkillTrigger = $state('');

	const project = $derived(projectsStore.active);
	const prompts = $derived(project?.prompts ?? {});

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

	const tabs = [
		{ id: 'start', label: 'Стартовый промпт' },
		{ id: 'common', label: 'Системный (Общий)' },
		{ id: 'model', label: 'Системный (Для модели)' }
	];

	function patch(p) {
		if (project) projectsStore.patchPrompts(project.id, p);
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
{:else}
	<nav class="tabs" aria-label="Вкладки промптов">
		{#each tabs as item (item.id)}
			<button
				type="button"
				class={tab === item.id ? 'tab active' : 'tab'}
				aria-pressed={tab === item.id}
				onclick={() => (tab = item.id)}
			>
				{item.label}
			</button>
		{/each}
	</nav>

	{#if tab === 'start'}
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
	{:else if tab === 'common'}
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

			<CopyCard title="Готовый системный (общий) промпт" text={commonText} copyLabel="Скопировать промпт">
				<CharCounter count={commonInfo.count} limit={commonInfo.limit} warnAt={commonInfo.warnAt} hint={commonInfo.hint} />
			</CopyCard>
		</div>
	{:else}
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

			<CopyCard title="Готовый системный промпт для модели" text={modelText} copyLabel="Скопировать промпт">
				<CharCounter count={modelInfo.count} limit={modelInfo.limit} warnAt={modelInfo.warnAt} hint={modelInfo.hint} />
			</CopyCard>
		</div>
	{/if}
{/if}

<style>
	.tabs {
		display: flex;
		gap: var(--sp-2);
		flex-wrap: wrap;
		margin-bottom: var(--sp-4);
	}

	.tab {
		border: 1px solid var(--c-border);
		background: var(--c-surface);
		border-radius: 999px;
		padding: var(--sp-2) var(--sp-4);
		cursor: pointer;
		font-size: var(--fs-sm);
	}

	.tab.active {
		background: var(--c-accent);
		border-color: var(--c-accent);
		color: var(--c-accent-text);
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

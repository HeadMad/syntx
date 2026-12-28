/**
 * Промпты проекта внутри расширения: стартовый, системный общий, системный для модели, Re-auth.
 * Только разметка: тексты считаются в app.js через protocol.js (composeStart/composeCommon/composeModel/composeReauth).
 */
import { esc, icon } from './ui.js';
import { SCENARIO_LIST, MODELS, BASE_ROLES, SKILLS, limitInfo } from './protocol.js';

export const PROMPT_TABS = [
	{ id: 'start', label: 'Стартовый', icon: 'rocket_launch' },
	{ id: 'common', label: 'Системный общий', icon: 'settings' },
	{ id: 'model', label: 'Системный для модели', icon: 'smart_toy' },
	{ id: 'reauth', label: 'Re-auth', icon: 'key' }
];

const chips = (groupId, selected, action) => `
	<div class="row" style="flex-wrap:wrap;gap:6px">
		${SKILLS.map(
			(skill) =>
				`<button class="seg-btn ${selected.includes(skill.id) ? 'active' : ''}"
					data-action="${action}" data-group="${esc(groupId)}" data-value="${esc(skill.id)}"
					title="${esc(skill.shortDesc ?? '')}">${esc(skill.name ?? skill.id)}</button>`
		).join('')}
	</div>`;

function paramsFor(tab, project) {
	const prompts = project.prompts ?? {};
	if (tab === 'start') {
		return `
			<div class="two">
				<label class="field">
					<span class="label">Сценарий</span>
					<select class="select" data-pfield="prompts.scenario">
						${SCENARIO_LIST.map(
							(item) =>
								`<option value="${esc(item.id)}" ${item.id === prompts.scenario ? 'selected' : ''}>${esc(item.title)}</option>`
						).join('')}
					</select>
				</label>
				<label class="field">
					<span class="label">Точка входа</span>
					<input class="input" data-pfield="prompts.entry" value="${esc(prompts.entry ?? '')}" placeholder="src/routes" />
				</label>
			</div>
			<label class="field">
				<span class="label">Задача</span>
				<textarea class="textarea" data-pfield="prompts.task" rows="2" placeholder="Опишите задачу одним абзацем">${esc(prompts.task ?? '')}</textarea>
			</label>
			<div class="field">
				<span class="label">Навыки</span>
				${chips('startSkills', prompts.startSkills ?? [], 'prompt-skill')}
			</div>`;
	}
	if (tab === 'common') {
		return `
			<div class="field">
				<span class="label">Навыки</span>
				${chips('commonSkills', prompts.commonSkills ?? [], 'prompt-skill')}
			</div>`;
	}
	if (tab === 'model') {
		return `
			<div class="two">
				<label class="field">
					<span class="label">Модель</span>
					<select class="select" data-pfield="prompts.modelId">
						${MODELS.map(
							(item) =>
								`<option value="${esc(item.id)}" ${item.id === prompts.modelId ? 'selected' : ''}>${esc(item.name)}</option>`
						).join('')}
					</select>
				</label>
				<label class="field">
					<span class="label">Роль</span>
					<select class="select" data-pfield="prompts.roleId">
						${BASE_ROLES.map(
							(item) =>
								`<option value="${esc(item.id)}" ${item.id === prompts.roleId ? 'selected' : ''}>${esc(item.title)}</option>`
						).join('')}
					</select>
				</label>
			</div>
			<div class="field">
				<span class="label">Навыки</span>
				${chips('modelSkills', prompts.modelSkills ?? [], 'prompt-skill')}
			</div>`;
	}
	return `<div class="hint">Сниппет Re-auth для песочницы: как поднять токен и клонировать репозиторий. Уходит в чат вместе со стартовым промптом.</div>`;
}

function actionButton(tab) {
	if (tab === 'start') {
		return `<button class="btn primary" data-action="apply-prompt" data-kind="start">${icon('send', 18)} Вставить в чат Syntx</button>`;
	}
	if (tab === 'common') {
		return `<button class="btn primary" data-action="apply-prompt" data-kind="system" data-scope="common">${icon('input', 18)} В системный промпт (общий)</button>`;
	}
	if (tab === 'model') {
		return `<button class="btn primary" data-action="apply-prompt" data-kind="system" data-scope="model">${icon('input', 18)} В системный промпт (для модели)</button>`;
	}
	return '';
}

/** Разметка секции промптов проекта. */
export function renderPrompts({ project, tab, prompts }) {
	const text = String(prompts?.[tab] ?? '');
	const info = limitInfo(text);
	const isSystem = tab === 'common' || tab === 'model';
	const badge =
		tab === 'reauth'
			? `<span class="badge">${info.count} симв.</span>`
			: `<span class="badge ${info.status === 'over' ? 'danger' : info.status === 'warn' ? 'paused' : ''}">${info.count} / ${info.limit}</span>`;
	return `
		<section class="card">
			<div class="head-row">
				<h2>Промпты</h2>
				${badge}
			</div>
			<nav class="tabs" role="tablist">
				${PROMPT_TABS.map(
					(item) =>
						`<button class="tab ${item.id === tab ? 'active' : ''}" role="tab" data-action="prompt-tab" data-tab="${esc(item.id)}">${icon(item.icon, 16)} ${esc(item.label)}</button>`
				).join('')}
			</nav>
			${paramsFor(tab, project)}
			<label class="field">
				<span class="label">Готовый текст</span>
				<textarea class="textarea mono" readonly rows="12" data-prompt-out>${esc(text)}</textarea>
			</label>
			${
				isSystem && info.status !== 'ok'
					? `<div class="hint">${esc(info.hint ?? '')}</div>`
					: ''
			}
			<div class="row">
				<button class="btn" data-action="copy-prompt" data-kind="${esc(tab)}">${icon('content_copy', 18)} Копировать</button>
				${actionButton(tab)}
				<span class="grow"></span>
				<span class="hint">${
					tab === 'start'
						? 'Стартовый — в поле ввода чата, отправляется вручную.'
						: tab === 'reauth'
							? 'Только копирование.'
							: 'Системный — в поле «Системный промпт» на странице Syntx (открывает настройки сам).'
				}</span>
			</div>
		</section>
	`;
}

/**
 * Мастер проекта внутри расширения (порт ProjectWizard из PWA на ванильный DOM).
 * Только разметка: состояние (черновик, шаг) держит app.js.
 */
import { esc, icon } from './ui.js';
import { ARCHETYPES, archetypeById } from './protocol.js';
import { RULES, SCENARIO_LIST, MODELS, BASE_ROLES } from './protocol.js';

export const WIZARD_STEPS = ['Формат репозитория', 'Модули и стек', 'Архитектура и запуск'];

const field = (label, inner) => `<label class="field"><span class="label">${esc(label)}</span>${inner}</label>`;

function segGroup(options, value, action) {
	return `<div class="seg">${options
		.map(
			(item) =>
				`<button class="seg-btn ${item.value === value ? 'active' : ''}" data-action="${action}" data-value="${esc(item.value)}">${esc(item.label)}</button>`
		)
		.join('')}</div>`;
}

function renderStep0(draft) {
	return `
		${field('Название', `<input class="input" data-wiz="name" value="${esc(draft.name)}" placeholder="Например: Мой сервис" />`)}
		${field('Описание', `<textarea class="textarea" data-wiz="description" rows="2">${esc(draft.description)}</textarea>`)}
		<div class="field">
			<span class="label">Формат репозитория</span>
			${segGroup(
				[
					{ value: 'single', label: 'Одиночный проект' },
					{ value: 'mono', label: 'Монорепозиторий' }
				],
				draft.format,
				'wizard-format'
			)}
		</div>
		${
			draft.format === 'mono'
				? field('Имя корня монорепо', `<input class="input" data-wiz="rootName" value="${esc(draft.rootName)}" />`)
				: ''
		}
	`;
}

function renderModule(module, index, mono) {
	const archetype = archetypeById(module.archetypeId);
	const stack = Array.isArray(module.stack) ? module.stack : [];
	const chips = [...(archetype?.stack ?? [])];
	for (const item of stack) if (!chips.includes(item)) chips.push(item);
	return `
		<div class="card" style="margin-bottom:10px">
			<div class="head-row">
				<strong>Модуль ${index + 1}</strong>
				<span class="grow"></span>
				${
					mono && index > 0
						? `<button class="btn ghost" data-action="wizard-module-remove" data-mod="${esc(module.id)}">${icon('delete', 16)}</button>`
						: ''
				}
			</div>
			<div class="two">
				<label class="field">
					<span class="label">Тип</span>
					<select class="select" data-wiz="module.archetype" data-mod="${esc(module.id)}">
						${ARCHETYPES.map(
							(item) =>
								`<option value="${esc(item.id)}" ${item.id === module.archetypeId ? 'selected' : ''}>${esc(item.title)}</option>`
						).join('')}
					</select>
				</label>
				<label class="field">
					<span class="label">Путь в репо</span>
					<input class="input" data-wiz="module.path" data-mod="${esc(module.id)}" value="${esc(module.path)}" placeholder="${mono ? 'apps/web' : '.'}" />
				</label>
			</div>
			<div class="field">
				<span class="label">Стек</span>
				<div class="row" style="flex-wrap:wrap;gap:6px">
					${chips
						.map(
							(item) =>
								`<button class="seg-btn ${stack.includes(item) ? 'active' : ''}" data-action="wizard-stack" data-mod="${esc(module.id)}" data-value="${esc(item)}">${esc(item)}</button>`
						)
						.join('')}
				</div>
			</div>
			<label class="field">
				<span class="label">Язык</span>
				<select class="select" data-wiz="module.lang" data-mod="${esc(module.id)}">
					${(archetype?.langs ?? ['JS']).map((lang) => `<option value="${esc(lang)}" ${lang === module.lang ? 'selected' : ''}>${esc(lang)}</option>`).join('')}
				</select>
			</label>
			<div class="hint">${esc(archetype?.summary ?? '')}</div>
		</div>
	`;
}

function renderStep1(draft) {
	const mono = draft.format === 'mono';
	return `
		<div class="hint">Модули проекта. У каждого — тип, путь в репозитории и стек технологий.</div>
		${draft.modules.map((module, index) => renderModule(module, index, mono)).join('')}
		${
			mono
				? `<button class="add-own" data-action="wizard-module-add">${icon('add', 18)} Добавить модуль</button>`
				: ''
		}
	`;
}

function renderStep2(draft) {
	const gh = draft.github ?? {};
	return `
		<label class="check">
			<input type="checkbox" data-wiz="atomicArch" ${draft.atomicArch ? 'checked' : ''} />
			<span>Атомарная архитектура (HeadMad): слои строго вниз</span>
		</label>
		<div class="field">
			<span class="label">Пакеты правил</span>
			<div class="row" style="flex-wrap:wrap;gap:6px">
				${RULES.map(
					(pack) =>
						`<button class="seg-btn ${pack.always || (draft.rules ?? []).includes(pack.id) ? 'active' : ''}"
							data-action="wizard-rule" data-value="${esc(pack.id)}"
							${pack.always || !draft.atomicArch ? 'disabled' : ''}
							title="${esc(pack.title ?? '')}">${esc(pack.title ?? pack.id)}</button>`
				).join('')}
			</div>
		</div>
		<label class="check">
			<input type="checkbox" data-wiz="memory" ${draft.memory ? 'checked' : ''} />
			<span>Вторая память (.ai/STATE.md, MAP.md, ai-sync)</span>
		</label>
		<label class="check">
			<input type="checkbox" data-wiz="github.enabled" ${gh.enabled ? 'checked' : ''} />
			<span>Работа через GitHub (клон и пуш из песочницы)</span>
		</label>
		${
			gh.enabled
				? `
			<div class="two">
				${field('URL репозитория', `<input class="input" data-wiz="github.repoUrl" value="${esc(gh.repoUrl)}" placeholder="https://github.com/owner/repo" />`)}
				${field('Ветка', `<input class="input" data-wiz="github.branch" value="${esc(gh.branch)}" />`)}
			</div>
			<div class="two">
				${field('Путь к токену в песочнице', `<input class="input" data-wiz="github.tokenPath" value="${esc(gh.tokenPath)}" />`)}
				${field('PAT (необязательно)', `<input class="input" type="password" data-wiz="github.pat" value="${esc(gh.pat)}" placeholder="ghp_…" />`)}
			</div>`
				: ''
		}
	`;
}

/** Разметка мастера проекта. */
export function renderWizard({ draft, step }) {
	const total = WIZARD_STEPS.length;
	const body = step === 0 ? renderStep0(draft) : step === 1 ? renderStep1(draft) : renderStep2(draft);
	return `
		<div class="row">
			<button class="btn" data-action="wizard-cancel">${icon('arrow_back', 18)} Проекты</button>
			<span class="badge">шаг ${step + 1} из ${total} · ${esc(WIZARD_STEPS[step])}</span>
		</div>
		<section class="card">
			<div class="head-row"><h2>Новый проект</h2></div>
			${body}
			<div class="row" style="margin-top:12px">
				${step > 0 ? `<button class="btn" data-action="wizard-prev">${icon('chevron_left', 18)} Назад</button>` : ''}
				<span class="grow"></span>
				${
					step < total - 1
						? `<button class="btn primary" data-action="wizard-next">Далее ${icon('chevron_right', 18)}</button>`
						: `<button class="btn primary" data-action="wizard-finish">${icon('check', 18)} Создать проект</button>`
				}
			</div>
		</section>
	`;
}

/** Подсказки для шага 2 из конфигов (используются в подвале мастера). */
export function wizardSummary(draft) {
	const archetype = archetypeById(draft.modules?.[0]?.archetypeId);
	return `${draft.format === 'mono' ? 'моно' : 'одиночный'}${archetype ? ` · ${archetype.title}` : ''}`;
}

export { SCENARIO_LIST, MODELS, BASE_ROLES };

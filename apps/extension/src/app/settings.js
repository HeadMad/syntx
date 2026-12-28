/** Отрисовка раздела «Настройки»: селекторы, нейросети, промпты, переписка, оркестратор. */
import { esc, icon, fmtTime, FEATURE_LABELS } from './ui.js';
import { DEFAULT_SELECTORS } from '../selectors.js';

export const SETTINGS_TABS = [
	{ id: 'selectors', title: 'Селекторы', icon: 'my_location' },
	{ id: 'models', title: 'Нейросети', icon: 'memory' },
	{ id: 'prompts', title: 'Промпты', icon: 'description' },
	{ id: 'history', title: 'Переписка', icon: 'history' },
	{ id: 'orchestrator', title: 'Оркестратор', icon: 'account_tree' }
];

export const SELECTOR_FIELDS = [
	{ key: 'input', label: 'Поле ввода', placeholder: 'textarea, [contenteditable]' },
	{ key: 'send', label: 'Кнопка отправки', placeholder: 'button[type="submit"]' },
	{ key: 'canvas', label: 'Полотно чата', placeholder: '.chat, main' },
	{ key: 'user', label: 'Сообщения пользователя', placeholder: '.message.user' },
	{ key: 'assistant', label: 'Ответы ИИ', placeholder: '.message.assistant' },
	{ key: 'model', label: 'Переключатель модели', placeholder: 'select.model, button.model' },
	{ key: 'modelOption', label: 'Опции списка моделей', placeholder: '[role="option"]' }
];

function selectorInput(ctx, projectId, binding, field) {
	const { picking } = ctx;
	const active = picking && picking.projectId === projectId && picking.bindingId === binding.id && picking.field === field.key;
	const value = binding.selectors?.[field.key] || DEFAULT_SELECTORS[field.key] || '';
	return `
		<div class="field selector-field">
			<span class="label">${esc(field.label)}</span>
			<div class="picker-row">
				<input class="input ${active ? 'picking' : ''}" placeholder="${esc(field.placeholder)}"
					data-field="binding.${esc(field.key)}" data-id="${esc(projectId)}" data-binding="${esc(binding.id)}"
					value="${esc(value)}" />
				<button class="btn icon pick-btn ${active ? 'active' : ''}" data-action="pick" data-id="${esc(projectId)}"
					data-binding="${esc(binding.id)}" data-key="${esc(field.key)}"
					title="${active ? 'Кликните элемент на странице…' : 'Выбрать элемент на странице'}">
					${icon(active ? 'touch_app' : 'ads_click', 20)}
				</button>
			</div>
			${active ? `<span class="hint picking-hint">${icon('error', 14)} Кликните элемент на странице (Esc — отмена)</span>` : ''}
		</div>`;
}

function renderSelectorsTab(ctx) {
	const { projects, projectId, bindings, picking } = ctx;
	if (!projects.length) {
		return `<div class="card"><div class="empty">${icon('folder_open', 36)}<div>Проектов нет — сначала создайте проект и привяжите страницу.</div></div></div>`;
	}
	return `
		<section class="card">
			<div class="head-row">
				<h2>Селекторы страницы</h2>
				<span class="hint">пикер → клик по элементу</span>
			</div>
			<div class="hint">
				Нажмите ${icon('ads_click', 16)} у поля и кликните нужный элемент на открытой странице чата: он подсветится аутлайном,
				селектор запишется в поле. В popup-окне попап закроется при клике — селектор всё равно сохранится.
			</div>
			${
				picking
					? `<div class="picking-banner">${icon('touch_app', 18)} Режим выбора: <b>${esc(picking.field)}</b> — кликните элемент на странице
						<button class="btn" data-action="pick-cancel">Отмена</button></div>`
					: ''
			}
			${
				bindings.length
					? bindings
							.map(
								(binding) => `
						<div class="bind-card">
							<div class="head-row">
								<span class="dot"></span>
								<strong class="bind-title">${esc(binding.title || 'Страница')}</strong>
								<span class="hint mono">${esc(binding.url)}</span>
							</div>
							<div class="selector-grid">
								${SELECTOR_FIELDS.map((field) => selectorInput(ctx, projectId, binding, field)).join('')}
							</div>
						</div>`
							)
							.join('')
					: `<div class="hint">У проекта нет привязанных страниц — вернитесь в проект и нажмите «Привязать текущую страницу».</div>`
			}
		</section>`;
}

function modelSelectOptions(models, selected) {
	return [
		`<option value="">— не выбрана —</option>`,
		...models.map(
			(model) => `<option value="${esc(model.id)}" ${model.id === selected ? 'selected' : ''}>${esc(model.name || model.modelId || model.id)}</option>`
		)
	].join('');
}

function renderModelsTab(ctx) {
	const { settings } = ctx;
	const models = settings.models ?? [];
	return `
		<section class="card">
			<div class="head-row">
				<h2>Нейросети проекта</h2>
				<button class="btn" data-action="model-add">${icon('add', 18)} Добавить модель</button>
			</div>
			<div class="hint">Каталог из <span class="mono">packages/protocol/configs/models.config.json</span>. Здесь задаются роли, функции и параметры моделей — они используются в промптах и при маршрутизации задач.</div>
			${models
				.map(
					(model, index) => `
				<div class="model-card ${model.enabled === false ? 'disabled' : ''}">
					<div class="head-row">
						<label class="check" title="Участвует в маршрутизации">
							<input type="checkbox" data-field="settings.models.${index}.enabled" ${model.enabled !== false ? 'checked' : ''} />
						</label>
						<input class="input grow" data-field="settings.models.${index}.name" value="${esc(model.name ?? '')}" placeholder="Название" />
						<button class="btn icon danger" data-action="model-delete" data-index="${index}" title="Удалить модель">${icon('delete', 18)}</button>
					</div>
					<div class="two">
						<label class="field">
							<span class="label">Провайдер</span>
							<input class="input" data-field="settings.models.${index}.vendor" value="${esc(model.vendor ?? '')}" />
						</label>
						<label class="field">
							<span class="label">ID модели (как на странице)</span>
							<input class="input mono" data-field="settings.models.${index}.modelId" value="${esc(model.modelId ?? '')}" placeholder="claude-haiku-5.5" />
						</label>
						<label class="field">
							<span class="label">Роли (через запятую)</span>
							<input class="input" data-field="settings.models.${index}.rolesText" value="${esc((model.roles ?? []).join(', '))}" placeholder="coder, reviewer" />
						</label>
						<label class="field">
							<span class="label">Temperature</span>
							<input class="input" type="number" step="0.1" min="0" max="2" data-field="settings.models.${index}.temperature"
								value="${model.temperature ?? ''}" placeholder="по умолчанию" />
						</label>
					</div>
					<div class="row features">
						${Object.entries(FEATURE_LABELS)
							.map(
								([key, label]) => `
							<label class="check">
								<input type="checkbox" data-field="settings.models.${index}.features.${key}" ${model.features?.[key] ? 'checked' : ''} />
								${esc(label)}
							</label>`
							)
							.join('')}
					</div>
					<label class="field">
						<span class="label">Системный промпт модели</span>
						<textarea class="textarea" rows="3" data-field="settings.models.${index}.systemPrompt"
							placeholder="Роль, ограничения и стиль этой модели">${esc(model.systemPrompt ?? '')}</textarea>
					</label>
				</div>`
				)
				.join('')}
			${models.length ? '' : `<div class="hint">Моделей нет — добавьте вручную или нажмите «Сбросить каталог».</div>`}
		</section>`;
}

function renderPromptsTab(ctx) {
	const { settings, dictionary } = ctx;
	const models = (settings.models ?? []).filter((model) => model.enabled !== false);
	return `
		<section class="card">
			<div class="head-row"><h2>Общий системный промпт</h2></div>
			<textarea class="textarea" rows="5" data-field="settings.prompts.common"
				placeholder="Общие правила для всех моделей проекта">${esc(settings.prompts?.common ?? '')}</textarea>
			<label class="check">
				<input type="checkbox" data-field="settings.prompts.dictionary" ${settings.prompts?.dictionary ? 'checked' : ''} />
				Добавлять компактный словарь функций в конец промпта
			</label>
			<div class="dict-box">
				<div class="row"><span class="label">Словарь функций для конца ответа</span>
					<button class="btn ghost" data-action="copy-dictionary">${icon('content_copy', 16)} Копировать</button>
				</div>
				<pre class="mono">${esc(dictionary)}</pre>
			</div>
		</section>

		<section class="card">
			<div class="head-row"><h2>Промпты моделей</h2><span class="hint">${models.length} шт.</span></div>
			${
				models.length
					? models
							.map((model) => {
								const index = (settings.models ?? []).findIndex((item) => item.id === model.id);
								return `
							<div class="model-card">
								<div class="head-row">
									<strong>${esc(model.name || model.modelId || 'Модель')}</strong>
									<span class="badge">${esc(model.vendor || '—')}</span>
									<span class="grow"></span>
									<button class="btn" data-action="send-prompt" data-model-index="${index}" title="Отправить итоговый промпт в чат">
										${icon('send', 16)} Отправить в чат
									</button>
								</div>
								<textarea class="textarea" rows="3" data-field="settings.models.${index}.systemPrompt"
									placeholder="Системный промпт этой модели">${esc(model.systemPrompt ?? '')}</textarea>
							</div>`;
							})
							.join('')
					: `<div class="hint">Нет включённых моделей — добавьте их на вкладке «Нейросети».</div>`
			}
		</section>`;
}

function renderHistoryTab(ctx) {
	const { settings, bindings } = ctx;
	return `
		<section class="card">
			<div class="head-row"><h2>Контроль переписки</h2></div>
			<div class="hint">Селекторы полотна, сообщений пользователя и ответов ИИ задаются на вкладке «Селекторы». Здесь — подсчёт и удаление лишних сообщений из истории, чтобы уменьшить контекст.</div>
			<div class="two">
				<label class="field">
					<span class="label">Оставлять последних сообщений</span>
					<input class="input" type="number" min="0" max="200" data-field="settings.history.keep"
						value="${Number(settings.history?.keep ?? 12)}" />
				</label>
			</div>
			${
				bindings.length
					? bindings
							.map(
								(binding) => `
						<div class="bind-card">
							<div class="head-row">
								<strong class="bind-title">${esc(binding.title || 'Страница')}</strong>
								<span class="hint mono">${esc(binding.url)}</span>
							</div>
							<div class="row">
								<button class="btn" data-action="history-count" data-id="${ctx.projectId}" data-binding="${esc(binding.id)}">
									${icon('calculate', 18)} Посчитать
								</button>
								<button class="btn" data-action="history-trim" data-id="${ctx.projectId}" data-binding="${esc(binding.id)}">
									${icon('delete_sweep', 18)} Удалить лишние
								</button>
							</div>
							<div class="hint" data-counts="${esc(binding.id)}">
								Пользователь: ${esc(binding.selectors?.user || 'селектор не задан')} · ИИ: ${esc(binding.selectors?.assistant || binding.selectors?.message || 'селектор не задан')}
								${
									ctx.counts?.[binding.id]
										? ` · <b>сейчас: пользователь ${ctx.counts[binding.id].user}, ИИ ${ctx.counts[binding.id].assistant}</b>`
										: ''
								}
							</div>
						</div>`
							)
							.join('')
					: `<div class="hint">Нет привязанных страниц.</div>`
			}
			<div class="hint">${icon('info', 14)} Удаляются DOM-узлы самых ранних сообщений на странице; последние N остаются. Действие необратимо до перезагрузки чата.</div>
		</section>`;
}

function renderOrchestratorTab(ctx) {
	const { settings, catalog } = ctx;
	const models = (settings.models ?? []).filter((model) => model.enabled !== false);
	const orch = settings.orchestrator ?? {};
	const rules = orch.rules ?? [];
	const roleOptions = (selected) => [
		`<option value="">— роль не задана —</option>`,
		...(catalog.roles ?? []).map((role) => `<option value="${esc(role.id)}" ${role.id === selected ? 'selected' : ''}>${esc(role.title || role.id)}</option>`)
	].join('');
	return `
		<section class="card">
			<div class="head-row"><h2>Режим работы</h2></div>
			<div class="field">
				<span class="label">Кто решает, какая модель выполняет задачу</span>
				<select class="select" data-field="settings.orchestrator.mode">
					<option value="single" ${orch.mode === 'single' ? 'selected' : ''}>Одна модель проекта</option>
					<option value="router" ${orch.mode === 'router' ? 'selected' : ''}>Маршрутизация по правилам</option>
					<option value="orchestrator" ${orch.mode === 'orchestrator' ? 'selected' : ''}>Единый оркестратор</option>
				</select>
			</div>
			<div class="field">
				<span class="label">Модель-оркестратор</span>
				<select class="select" data-field="settings.orchestrator.modelId">${modelSelectOptions(models, orch.modelId)}</select>
			</div>
			<label class="field">
				<span class="label">Системный промпт оркестратора</span>
				<textarea class="textarea" rows="5" data-field="settings.orchestrator.prompt">${esc(orch.prompt ?? '')}</textarea>
			</label>
			<div class="row">
				<button class="btn" data-action="send-orchestrator">${icon('send', 16)} Отправить промпт оркестратора в чат</button>
				<button class="btn ghost" data-action="copy-orchestrator">${icon('content_copy', 16)} Копировать промпт</button>
			</div>
			<div class="hint">
				${icon('info', 14)} Оркестратор получает цель и отдаёт команды <span class="mono">next{task, assign, role, delay}</span>:
				расширение переключит модель на странице (селекторы «Переключатель модели» / «Опции списка моделей») и добавит роль в текст задачи.
				В режиме «Маршрутизация» модель и роль выбираются по правилам ниже — по тексту задачи или по полям <span class="mono">assign</span>/<span class="mono">role</span> из команды.
			</div>
		</section>

		<section class="card">
			<div class="head-row">
				<h2>Правила маршрутизации</h2>
				<button class="btn" data-action="rule-add">${icon('add', 18)} Добавить правило</button>
			</div>
			${
				rules.length
					? rules
							.map(
								(rule, index) => `
						<div class="model-card">
							<div class="head-row">
								<input class="input grow" data-field="settings.orchestrator.rules.${index}.name" value="${esc(rule.name ?? '')}" placeholder="Название правила" />
								<button class="btn icon danger" data-action="rule-delete" data-index="${index}" title="Удалить правило">${icon('delete', 18)}</button>
							</div>
							<div class="two">
								<label class="field">
									<span class="label">Когда применять (regex / подстрока)</span>
									<input class="input mono" data-field="settings.orchestrator.rules.${index}.match" value="${esc(rule.match ?? '')}" placeholder="рефактор|review" />
								</label>
								<label class="field">
									<span class="label">Модель-исполнитель</span>
									<select class="select" data-field="settings.orchestrator.rules.${index}.modelId">${modelSelectOptions(models, rule.modelId)}</select>
								</label>
								<label class="field">
									<span class="label">Роль</span>
									<select class="select" data-field="settings.orchestrator.rules.${index}.role">${roleOptions(rule.role)}</select>
								</label>
							</div>
							<label class="field">
								<span class="label">Дополнительный промпт шага</span>
								<textarea class="textarea" rows="2" data-field="settings.orchestrator.rules.${index}.prompt">${esc(rule.prompt ?? '')}</textarea>
							</label>
						</div>`
							)
							.join('')
					: `<div class="hint">Правил пока нет. Например: <span class="mono">рефактор</span> → модель-кодер, роль <span class="mono">coder</span>.</div>`
			}
		</section>`;
}

export function renderSettings(ctx) {
	const tab = ctx.tab ?? 'selectors';
	const { projects, projectId, catalog } = ctx;
	const tabsHtml = SETTINGS_TABS.map(
		(item) => `
		<button class="tab ${item.id === tab ? 'active' : ''}" role="tab" data-action="settings-tab" data-tab="${item.id}">
			${icon(item.icon, 18)} <span>${esc(item.title)}</span>
		</button>`
	).join('');

	const projectSelect =
		projects.length > 1
			? `<label class="field project-pick">
					<span class="label">Проект</span>
					<select class="select" data-field="ui.settingsProject">
						${projects.map((project) => `<option value="${esc(project.id)}" ${project.id === projectId ? 'selected' : ''}>${esc(project.name)}</option>`).join('')}
					</select>
				</label>`
			: '';

	let body = '';
	if (tab === 'selectors') body = renderSelectorsTab(ctx);
	else if (tab === 'models') body = renderModelsTab(ctx);
	else if (tab === 'prompts') body = renderPromptsTab(ctx);
	else if (tab === 'history') body = renderHistoryTab(ctx);
	else if (tab === 'orchestrator') body = renderOrchestratorTab(ctx);

	return `
		<div class="row">
			<button class="btn" data-action="settings-back">${icon('arrow_back', 18)} Назад</button>
			<span class="hint">Настройки расширения · каталог: ${(catalog.roles ?? []).length} ролей</span>
		</div>
		<nav class="tabs" role="tablist">${tabsHtml}</nav>
		${projectSelect}
		${body}`;
}

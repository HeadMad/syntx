import {
	DEFAULT_AGENT,
	DEFAULT_ORCHESTRATOR_PROMPT,
	COMMAND_DICTIONARY,
	formatState,
	parseState
} from '../commands.js';
import { esc, icon, fmtTime, newId, normalizeUrl, normalizeLayout, setByPath } from './ui.js';
import { renderSettings } from './settings.js';

const ARCHETYPE_ICONS = {
	'web-pwa': 'public',
	'mobile-capacitor': 'smartphone',
	tma: 'send',
	'tg-bot': 'smart_toy',
	'backend-api': 'dns',
	'lib-cli': 'inventory_2',
	custom: 'code'
};

const DEFAULTS = { projects: [], bindings: {}, runs: {}, settings: {} };
const IS_EMBEDDED = new URLSearchParams(location.search).has('embedded');

let state = structuredClone(DEFAULTS);
let catalog = { models: [], roles: [] };
let view = { name: 'list', projectId: null };
let prevView = null;
let settingsTab = 'selectors';
let settingsProjectId = null;
let menuOpen = false;
let picking = null;
let historyCounts = {};
let message = '';
let messageTimer = null;
let newProjectName = '';
let firstTask = '';
let lastSnapshot = '';

function flash(text) {
	message = text;
	clearTimeout(messageTimer);
	messageTimer = setTimeout(() => {
		message = '';
		render();
	}, 2800);
	render();
}

// ---------- нормализация ----------
function normalizeAgent(raw = {}) {
	return {
		autoContinue: raw.autoContinue ?? DEFAULT_AGENT.autoContinue,
		minDelay: Number(raw.minDelay ?? DEFAULT_AGENT.minDelay),
		maxIterations: Number(raw.maxIterations ?? DEFAULT_AGENT.maxIterations),
		continuation: String(raw.continuation ?? DEFAULT_AGENT.continuation),
		systemPrompt: String(raw.systemPrompt ?? ''),
		state: raw.state && typeof raw.state === 'object' ? raw.state : {}
	};
}

function normalizeRun(raw = {}) {
	return {
		status: ['running', 'paused'].includes(raw.status) ? raw.status : 'idle',
		bindingId: raw.bindingId ?? null,
		iteration: Number(raw.iteration) || 0,
		queue: Array.isArray(raw.queue) ? raw.queue : [],
		nextAt: Number(raw.nextAt) || 0,
		activeModel: String(raw.activeModel ?? ''),
		log: Array.isArray(raw.log) ? raw.log : []
	};
}

function normalizeProject(raw) {
	const source = raw?.project && typeof raw.project === 'object' ? raw.project : raw;
	if (!source || typeof source !== 'object') return null;
	return {
		id: String(source.id || newId('prj')),
		name: String(source.name ?? '').trim() || 'Новый проект',
		description: String(source.description ?? '').trim(),
		format: source.format === 'mono' ? 'mono' : 'single',
		modules: Array.isArray(source.modules) ? source.modules : [{ id: 'mod-1', archetypeId: 'web-pwa' }],
		createdAt: Number(source.createdAt) || Date.now(),
		updatedAt: Number(source.updatedAt) || Date.now(),
		agent: normalizeAgent(source.agent)
	};
}

function normalizeModel(raw = {}) {
	return {
		id: String(raw.id || newId('mdl')),
		name: String(raw.name ?? raw.modelId ?? 'Модель'),
		vendor: String(raw.vendor ?? ''),
		modelId: String(raw.modelId ?? raw.id ?? ''),
		roles: Array.isArray(raw.roles) ? raw.roles.map(String) : [],
		features: {
			thinking: false,
			planning: false,
			deep_research: false,
			vision: false,
			tools: false,
			...(raw.features && typeof raw.features === 'object' ? raw.features : {})
		},
		temperature:
			raw.temperature === '' || raw.temperature === null || raw.temperature === undefined ? null : Number(raw.temperature),
		systemPrompt: String(raw.systemPrompt ?? ''),
		enabled: raw.enabled !== false
	};
}

function normalizeRule(raw = {}) {
	return {
		id: String(raw.id || newId('rule')),
		name: String(raw.name ?? ''),
		match: String(raw.match ?? ''),
		modelId: String(raw.modelId ?? ''),
		role: String(raw.role ?? ''),
		prompt: String(raw.prompt ?? '')
	};
}

function normalizeSettings(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const orch = source.orchestrator && typeof source.orchestrator === 'object' ? source.orchestrator : {};
	return {
		theme: source.theme === 'dark' ? 'dark' : 'light',
		layout: normalizeLayout(source.layout),
		prompts: {
			common: String(source.prompts?.common ?? ''),
			dictionary: source.prompts?.dictionary !== false
		},
		models: Array.isArray(source.models) ? source.models.map(normalizeModel) : null,
		history: { keep: Math.max(0, Number(source.history?.keep ?? 12)) },
		orchestrator: {
			mode: ['single', 'router', 'orchestrator'].includes(orch.mode) ? orch.mode : 'single',
			modelId: String(orch.modelId ?? ''),
			prompt: String(orch.prompt ?? DEFAULT_ORCHESTRATOR_PROMPT),
			rules: Array.isArray(orch.rules) ? orch.rules.map(normalizeRule) : []
		}
	};
}

// ---------- загрузка / сохранение ----------
async function loadCatalog() {
	try {
		const response = await fetch(chrome.runtime.getURL('src/catalog.json'));
		catalog = await response.json();
	} catch {
		catalog = { models: [], roles: [] };
	}
}

function seedModels() {
	return (catalog.models ?? []).map((model) =>
		normalizeModel({
			id: model.id,
			name: model.name,
			vendor: model.vendor,
			modelId: model.id,
			roles: model.roles,
			features: model.features,
			temperature: null,
			systemPrompt: '',
			enabled: true
		})
	);
}

function applySurface() {
	const surface = IS_EMBEDDED ? 'embedded' : state.settings.layout.mode === 'popup' ? 'popup' : 'side';
	document.documentElement.dataset.surface = surface;
	document.documentElement.dataset.theme = state.settings.theme;
}

async function load() {
	const stored = await chrome.storage.local.get(DEFAULTS);
	state = stored;
	const settings = normalizeSettings(stored.settings);
	if (!settings.models) settings.models = seedModels();
	state.settings = settings;
	applySurface();
	if (picking) {
		const binding = bindingsOf(picking.projectId).find((item) => item.id === picking.bindingId);
		const current = binding?.selectors?.[picking.field] ?? '';
		if (binding && current && current !== picking.before) picking = null;
	}
	// без изменений не перерисовываем: DOM остаётся стабильным для кликов и ввода
	const snapshot = JSON.stringify(state);
	if (snapshot === lastSnapshot) return;
	lastSnapshot = snapshot;
	render();
}

async function save(patch) {
	await chrome.storage.local.set(patch);
}

async function saveSettings(next) {
	state.settings = normalizeSettings(next);
	await save({ settings: state.settings });
}

async function patchSettings(mutator) {
	const next = structuredClone(normalizeSettings(state.settings));
	mutator(next);
	await saveSettings(next);
}

function activeProject() {
	return (state.projects ?? []).find((item) => item.id === view.projectId) ?? null;
}

function bindingsOf(projectId) {
	return state.bindings?.[projectId] ?? [];
}

function runOf(projectId) {
	return normalizeRun(state.runs?.[projectId]);
}

function projectSummary(project) {
	return project.format === 'mono' ? `моно · ${project.modules?.length ?? 0} мод.` : 'одиночный';
}

function currentSettingsProjectId() {
	const projects = state.projects ?? [];
	if (settingsProjectId && projects.some((item) => item.id === settingsProjectId)) return settingsProjectId;
	return projects[0]?.id ?? null;
}

// ---------- шапка и меню ----------
function renderHeader() {
	const layout = state.settings.layout;
	const theme = state.settings.theme;
	const modeBtn = (mode, iconName, title) => `
		<button class="seg-btn ${layout.mode === mode ? 'active' : ''}" role="tab" aria-selected="${layout.mode === mode}"
			data-action="layout-mode" data-mode="${mode}" title="${esc(title)}">${icon(iconName, 20)}</button>`;
	const menu = menuOpen
		? `<div class="menu-panel" role="menu">
				<div class="menu-label">Расположение интерфейса</div>
				<div class="seg" role="tablist" aria-label="Расположение">
					${modeBtn('popup', 'open_in_new', 'Всплывающее окно (popup)')}
					${modeBtn('side', 'view_sidebar', 'Боковая колонка браузера')}
					${modeBtn('embedded', 'picture_in_picture_alt', 'Встроить в страницу')}
				</div>
				${
					layout.mode === 'embedded'
						? `<div class="menu-label">Сторона панели и ширина</div>
							<div class="menu-inline">
								<div class="seg" role="tablist" aria-label="Сторона панели">
									<button class="seg-btn ${layout.side === 'left' ? 'active' : ''}" role="tab" data-action="layout-side" data-side="left" title="Слева">${icon('dock_to_left', 20)}</button>
									<button class="seg-btn ${layout.side === 'right' ? 'active' : ''}" role="tab" data-action="layout-side" data-side="right" title="Справа">${icon('dock_to_right', 20)}</button>
								</div>
								<span class="hint" id="layout-width-val">${layout.width}px</span>
							</div>
							<input class="range" type="range" min="300" max="860" step="10" value="${layout.width}" data-field="layout.width" aria-label="Ширина панели" />`
						: ''
				}
				<div class="menu-sep"></div>
				<button class="menu-item" role="menuitemcheckbox" aria-checked="${theme === 'dark'}" data-action="toggle-theme">
					${icon(theme === 'dark' ? 'dark_mode' : 'light_mode', 20)}
					<span class="grow">Тёмная тема</span>
					<span class="switch ${theme === 'dark' ? 'on' : ''}"></span>
				</button>
			</div>`
		: '';

	return `
		<header class="top">
			<div class="brand">
				<span class="logo" aria-hidden="true">S</span>
				<span>
					<span class="brand-name" style="display:block">SYNTAX</span>
					<span class="brand-tag">ai toolkit · extension</span>
				</span>
			</div>
			<div class="head-actions">
				<button class="btn ghost icon ${view.name === 'settings' ? 'active' : ''}" data-action="open-settings" title="Настройки">${icon('settings', 20)}</button>
				${IS_EMBEDDED ? `<button class="btn ghost icon" data-action="panel-close" title="Свернуть панель">${icon('close', 20)}</button>` : ''}
				<button class="btn ghost icon ${menuOpen ? 'active' : ''}" data-action="toggle-menu" aria-haspopup="menu" aria-expanded="${menuOpen}" title="Меню">${icon('more_vert', 20)}</button>
			</div>
			${menu}
		</header>`;
}

// ---------- список проектов ----------
function renderListView() {
	const projects = state.projects ?? [];
	return `
		<div class="row">
			<button class="btn primary" data-action="create-project">${icon('add', 18)} Новый проект</button>
			<button class="btn" data-action="import-click">${icon('upload_file', 18)} Импортировать JSON</button>
			<input id="import-file" type="file" accept=".json,application/json" style="display:none" />
		</div>
		${
			projects.length
				? `<div class="list">
						${projects
							.map((project) => {
								const run = runOf(project.id);
								const bindings = bindingsOf(project.id).length;
								const status = run.status === 'running' ? ' · агент работает' : run.status === 'paused' ? ' · пауза' : '';
								const iconName = ARCHETYPE_ICONS[project.modules?.[0]?.archetypeId] ?? 'folder';
								return `<button class="item" data-action="open-project" data-id="${esc(project.id)}">
									<span class="item-icon">${icon(iconName, 20)}</span>
									<span class="item-text">
										<strong>${esc(project.name)}</strong>
										<span>${esc(projectSummary(project))} · страниц: ${bindings} · изм. ${esc(fmtTime(project.updatedAt))}${status}</span>
									</span>
									${icon('chevron_right', 20)}
								</button>`;
							})
							.join('')}
					</div>`
				: `<div class="card"><div class="empty">${icon('folder_open', 36)}<div>Проектов пока нет. Создайте новый или импортируйте JSON-конфиг из PWA-мастера.</div></div></div>`
		}
		<div class="card">
			<div class="head-row"><h2>Как это работает</h2></div>
			<div class="hint">
				1. Привяжите проект к странице чата — расширение цепляется к полю ввода и ответам на этой странице.<br />
				2. В конце ответа нейросеть пишет блок <span class="mono">\`\`\`syntx</span> с командой <span class="mono">next</span> — расширение само отправит следующий шаг.<br />
				3. Селекторы, модели, промпты и оркестратор настраиваются в ${icon('settings', 14)} настройках.
			</div>
		</div>`;
}

// ---------- проект ----------
function renderProjectView() {
	const project = activeProject();
	if (!project) {
		view = { name: 'list', projectId: null };
		return renderListView();
	}
	const bindings = bindingsOf(project.id);
	const run = runOf(project.id);
	const agent = normalizeAgent(project.agent);
	const statusLabel = run.status === 'running' ? 'Работает' : run.status === 'paused' ? 'Пауза' : 'Остановлен';
	const remaining = run.nextAt && run.nextAt > Date.now() ? Math.ceil((run.nextAt - Date.now()) / 1000) : 0;

	return `
		<div class="row">
			<button class="btn" data-action="back">${icon('arrow_back', 18)} Проекты</button>
			<span class="badge ${run.status}">${statusLabel}</span>
			<span class="badge">шаг ${run.iteration}</span>
			<span class="badge">в очереди ${run.queue.length}</span>
			<span class="badge" id="next-tick">${remaining ? `следующая через ${remaining} с` : 'ожидание ответа'}</span>
		</div>

		<section class="card">
			<div class="head-row"><h2>Проект</h2></div>
			<label class="field">
				<span class="label">Название</span>
				<input class="input" data-field="project.name" data-id="${esc(project.id)}" value="${esc(project.name)}" />
			</label>
			<label class="field">
				<span class="label">Описание</span>
				<textarea class="textarea" data-field="project.description" data-id="${esc(project.id)}" rows="2">${esc(project.description)}</textarea>
			</label>
			<div class="row">
				<span class="hint">${esc(projectSummary(project))} · изм. ${esc(fmtTime(project.updatedAt))}</span>
				<span class="grow"></span>
				<button class="btn danger" data-action="delete-project" data-id="${esc(project.id)}">${icon('delete', 16)} Удалить</button>
			</div>
		</section>

		<section class="card">
			<div class="head-row">
				<h2>Привязка к страницам</h2>
				<span class="hint">${bindings.length} шт.</span>
			</div>
			${
				bindings.length
					? `<div class="list">
							${bindings
								.map(
									(binding) => `<div class="item" style="cursor:default;align-items:flex-start">
										<span class="dot ${binding.id === run.bindingId ? 'on' : ''}"></span>
										<span class="item-text">
											<strong>${esc(binding.title || 'Страница')}</strong>
											<span class="mono">${esc(binding.url)}</span>
											<span>${binding.lastSeenAt ? `видна ${esc(fmtTime(binding.lastSeenAt))}` : 'ещё не открывалась'}</span>
										</span>
										<span class="row actions-col">
											<button class="btn" data-action="open-binding" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">${icon('open_in_new', 16)} Открыть</button>
											<button class="btn" data-action="test-binding" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">${icon('wifi_tethering', 16)} Проверить</button>
											<button class="btn danger" data-action="unbind" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">${icon('link_off', 16)} Отвязать</button>
										</span>
									</div>`
								)
								.join('')}
						</div>`
					: `<div class="hint">Страниц пока нет — откройте вкладку с чатом и нажмите «Привязать текущую страницу».</div>`
			}
			<div class="row">
				<button class="add-own" data-action="bind-current" data-id="${esc(project.id)}">${icon('add_link', 18)} Привязать текущую страницу</button>
				<button class="add-own" data-action="open-settings" data-tab="selectors" data-project="${esc(project.id)}">${icon('my_location', 18)} Селекторы страницы</button>
			</div>
			<div class="hint">Проект можно привязать и к другой странице чата — просто откройте её и привяжите ещё раз. Пустые селекторы означают автоопределение поля ввода и кнопки отправки.</div>
		</section>

		<section class="card">
			<div class="head-row"><h2>Агент</h2></div>
			<label class="field">
				<span class="label">Первая задача</span>
				<textarea class="textarea" id="first-task" rows="3" placeholder="Например: продолжи проект с шага из .ai/STATE.md">${esc(firstTask)}</textarea>
			</label>
			<div class="row">
				<button class="btn primary" data-action="start" data-id="${esc(project.id)}">${icon('play_arrow', 18)} Старт</button>
				<button class="btn" data-action="pause" data-id="${esc(project.id)}">${icon('pause', 18)} Пауза</button>
				<button class="btn" data-action="resume" data-id="${esc(project.id)}">${icon('not_started', 18)} Продолжить</button>
				<button class="btn danger" data-action="stop" data-id="${esc(project.id)}">${icon('stop', 18)} Стоп</button>
			</div>
			<div class="two">
				<label class="field">
					<span class="label">Мин. задержка, с</span>
					<input class="input" type="number" min="0" max="3600" data-field="agent.minDelay" data-id="${esc(project.id)}" value="${Number(agent.minDelay)}" />
				</label>
				<label class="field">
					<span class="label">Лимит шагов</span>
					<input class="input" type="number" min="1" max="10000" data-field="agent.maxIterations" data-id="${esc(project.id)}" value="${Number(agent.maxIterations)}" />
				</label>
			</div>
			<label class="check">
				<input type="checkbox" data-field="agent.autoContinue" data-id="${esc(project.id)}" ${agent.autoContinue ? 'checked' : ''} />
				Продолжать самому, если модель не прислала команду
			</label>
			<label class="field">
				<span class="label">Задача-продолжение по умолчанию</span>
				<textarea class="textarea" data-field="agent.continuation" data-id="${esc(project.id)}" rows="2">${esc(agent.continuation)}</textarea>
			</label>
			<label class="field">
				<span class="label">Состояние агента (key=value, по строке)</span>
				<textarea class="textarea" data-field="agent.state" data-id="${esc(project.id)}" rows="2">${esc(formatState(agent.state))}</textarea>
			</label>
			<label class="field">
				<span class="label">Системный промпт проекта</span>
				<textarea class="textarea" data-field="agent.systemPrompt" data-id="${esc(project.id)}" rows="4" placeholder="Вставьте системный промпт из PWA-мастера — в нём уже есть блок команд syntx">${esc(agent.systemPrompt)}</textarea>
			</label>
			<button class="btn" data-action="send-system" data-id="${esc(project.id)}">${icon('send', 16)} Отправить системный промпт в чат</button>
			<div class="hint">
				Команды из ответа: <span class="mono">next</span> — следующая задача, <span class="mono">queue</span> — пачка задач, <span class="mono">wait</span> — пауза, <span class="mono">set</span> — состояние, <span class="mono">open</span> — другая страница, <span class="mono">notify</span> — уведомление, <span class="mono">stop</span> — конец работы.
			</div>
		</section>

		<section class="card">
			<div class="head-row">
				<h2>Журнал</h2>
				<button class="btn ghost" data-action="clear-log" data-id="${esc(project.id)}">${icon('clear_all', 18)} Очистить</button>
			</div>
			${
				run.log.length
					? `<div class="log">${run.log
							.slice(-40)
							.reverse()
							.map(
								(entry) => `<div class="log-row ${esc(entry.kind)}">
									<span class="log-time">${esc(new Date(entry.ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' }))}</span>
									<span class="log-text">${esc(entry.text)}</span>
								</div>`
							)
							.join('')}</div>`
					: `<div class="hint">Пока пусто.</div>`
			}
		</section>`;
}

// ---------- рендер ----------
function render() {
	const app = document.getElementById('app');
	if (!app) return;
	let body = '';
	if (view.name === 'settings') {
		const projectId = currentSettingsProjectId();
		body = renderSettings({
			settings: state.settings,
			projects: state.projects ?? [],
			projectId,
			bindings: bindingsOf(projectId),
			tab: settingsTab,
			picking,
			catalog,
			dictionary: COMMAND_DICTIONARY,
			counts: historyCounts
		});
	} else if (view.name === 'project') body = renderProjectView();
	else body = renderListView();

	app.innerHTML = `
		${renderHeader()}
		<main class="content">${body}</main>
		${message ? `<div class="toast">${esc(message)}</div>` : ''}
	`;
	updateTicker();
}

function updateTicker() {
	const el = document.getElementById('next-tick');
	if (!el || view.name !== 'project') return;
	const run = runOf(view.projectId);
	if (!run.nextAt) {
		el.textContent = 'ожидание ответа';
		return;
	}
	const remaining = Math.ceil((run.nextAt - Date.now()) / 1000);
	el.textContent = remaining > 0 ? `следующая через ${remaining} с` : 'отправляем…';
}

function patchProject(projectId, patch) {
	const projects = (state.projects ?? []).map((project) =>
		project.id === projectId ? { ...project, ...patch, updatedAt: Date.now() } : project
	);
	state.projects = projects;
	return save({ projects });
}

function patchAgent(projectId, patch) {
	const project = (state.projects ?? []).find((item) => item.id === projectId) ?? activeProject();
	if (!project) return;
	const agent = { ...normalizeAgent(project.agent), ...patch };
	return patchProject(projectId, { agent });
}

// ---------- действия ----------
async function importJson(file) {
	try {
		const data = JSON.parse(await file.text());
		const project = normalizeProject(data);
		if (!project) throw new Error('bad config');
		if ((state.projects ?? []).some((item) => item.id === project.id)) project.id = newId('prj');
		await save({ projects: [project, ...(state.projects ?? [])] });
		flash(`Проект «${project.name}» импортирован`);
	} catch {
		flash('Не удалось прочитать JSON-конфиг проекта');
	}
}

async function createProject() {
	const project = normalizeProject({
		name: newProjectName.trim() || 'Новый проект',
		modules: [{ id: 'mod-1', archetypeId: 'web-pwa' }]
	});
	const projects = [project, ...(state.projects ?? [])];
	state = { ...state, projects };
	newProjectName = '';
	view = { name: 'project', projectId: project.id };
	render();
	await save({ projects });
}

async function bindCurrentPage(projectId) {
	const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
	if (!tab?.url || !/^https?:/.test(tab.url)) {
		flash('Эту страницу нельзя привязать — откройте обычный сайт');
		return;
	}
	const url = normalizeUrl(tab.url);
	const list = bindingsOf(projectId);
	if (list.some((binding) => binding.url === url)) {
		flash('Эта страница уже привязана к проекту');
		return;
	}
	const binding = {
		id: newId('bind'),
		url,
		title: tab.title ?? '',
		selectors: { input: '', send: '', message: '', canvas: '', user: '', assistant: '', model: '', modelOption: '' },
		createdAt: Date.now(),
		lastSeenAt: Date.now()
	};
	await save({ bindings: { ...state.bindings, [projectId]: [...list, binding] } });
	chrome.tabs.sendMessage(tab.id, { type: 'content:refresh' }).catch(() => {});
	flash('Страница привязана');
}

async function openBinding(binding) {
	const tabs = await chrome.tabs.query({});
	const tab = tabs.find((item) => item.url && normalizeUrl(item.url) === binding.url);
	if (tab) {
		await chrome.tabs.update(tab.id, { active: true });
		await chrome.windows.update(tab.windowId, { focused: true });
	} else {
		await chrome.tabs.create({ url: binding.url });
	}
}

async function runAction(action, extra = {}) {
	const result = await chrome.runtime.sendMessage({ type: 'ui:action', action, ...extra });
	if (result?.ok === false) flash(result.error || 'Ошибка');
	return result;
}

function effectivePrompt(model) {
	const settings = state.settings;
	const parts = [];
	if (settings.prompts?.common?.trim()) parts.push(settings.prompts.common.trim());
	if (settings.prompts?.dictionary) parts.push(COMMAND_DICTIONARY);
	if (model?.systemPrompt?.trim()) parts.push(model.systemPrompt.trim());
	return parts.join('\n\n');
}

function orchestratorPrompt() {
	const orch = state.settings.orchestrator;
	const models = (state.settings.models ?? []).filter((model) => model.enabled !== false);
	const lines = [orch.prompt?.trim() || DEFAULT_ORCHESTRATOR_PROMPT];
	if (state.settings.prompts?.dictionary) lines.push(COMMAND_DICTIONARY);
	if (models.length) {
		lines.push(
			'Исполнители:\n' +
				models.map((model) => `- ${model.modelId || model.id} (${model.name}): роли ${(model.roles ?? []).join(', ') || 'любые'}`).join('\n')
		);
	}
	return lines.join('\n\n');
}

async function sendSettingsProjectText(text) {
	const projectId = currentSettingsProjectId();
	if (!projectId) {
		flash('Сначала создайте проект и привяжите страницу');
		return;
	}
	const result = await runAction('task:send', { projectId, text });
	if (result?.ok) flash('Отправлено в чат');
}

async function setLayout(patch) {
	const layout = { ...state.settings.layout, ...patch };
	if (patch.mode) layout.panelOpen = true;
	await patchSettings((s) => {
		s.layout = layout;
	});
}

// ---------- события ----------
document.addEventListener('click', async (event) => {
	const target = event.target.closest('[data-action]');
	if (!target) {
		if (menuOpen && !event.target.closest('.menu-panel')) {
			menuOpen = false;
			render();
		}
		return;
	}
	const action = target.dataset.action;
	const projectId = target.dataset.id;
	const bindingId = target.dataset.binding;

	if (action === 'toggle-menu') {
		menuOpen = !menuOpen;
		render();
		return;
	}
	if (action === 'open-settings') {
		if (view.name !== 'settings') prevView = { ...view };
		view = { name: 'settings', projectId: view.projectId ?? null };
		if (target.dataset.project) settingsProjectId = target.dataset.project;
		else if (view.projectId) settingsProjectId = view.projectId;
		if (target.dataset.tab) settingsTab = target.dataset.tab;
		menuOpen = false;
		render();
		return;
	}
	if (action === 'settings-back') {
		view = prevView ?? { name: 'list', projectId: null };
		prevView = null;
		render();
		return;
	}
	if (action === 'settings-tab') {
		settingsTab = target.dataset.tab;
		render();
		return;
	}
	if (action === 'layout-mode') {
		const mode = target.dataset.mode;
		await setLayout({ mode });
		if (mode === 'side') {
			try {
				const win = await chrome.windows.getLastFocused();
				chrome.sidePanel.open({ windowId: win.id }).catch(() => {});
			} catch {
				/* панель откроется по клику на иконку */
			}
		}
		return;
	}
	if (action === 'layout-side') {
		await setLayout({ side: target.dataset.side });
		return;
	}
	if (action === 'toggle-theme') {
		await patchSettings((s) => {
			s.theme = s.theme === 'dark' ? 'light' : 'dark';
		});
		return;
	}
	if (action === 'close-menu') {
		menuOpen = false;
		render();
		return;
	}
	if (action === 'panel-close') {
		await runAction('panel:close');
		return;
	}
	if (action === 'back') {
		view = { name: 'list', projectId: null };
		render();
		return;
	}
	if (action === 'open-project') {
		view = { name: 'project', projectId };
		render();
		return;
	}
	if (action === 'create-project') {
		await createProject();
		return;
	}
	if (action === 'import-click') {
		document.getElementById('import-file')?.click();
		return;
	}
	if (action === 'delete-project') {
		if (!confirm('Удалить проект из расширения?')) return;
		const projects = (state.projects ?? []).filter((item) => item.id !== projectId);
		const bindings = { ...state.bindings };
		const runs = { ...state.runs };
		delete bindings[projectId];
		delete runs[projectId];
		view = { name: 'list', projectId: null };
		await save({ projects, bindings, runs });
		return;
	}
	if (action === 'bind-current') {
		await bindCurrentPage(projectId);
		return;
	}
	if (action === 'unbind') {
		const list = bindingsOf(projectId).filter((binding) => binding.id !== bindingId);
		await save({ bindings: { ...state.bindings, [projectId]: list } });
		flash('Страница отвязана');
		return;
	}
	if (action === 'open-binding') {
		const binding = bindingsOf(projectId).find((item) => item.id === bindingId);
		if (binding) await openBinding(binding);
		return;
	}
	if (action === 'test-binding') {
		const result = await runAction('binding:test', { projectId, bindingId });
		if (result?.ok) flash('Страница отвечает, поле ввода найдено');
		return;
	}
	if (action === 'pick') {
		const field = target.dataset.key;
		const binding = bindingsOf(projectId).find((item) => item.id === bindingId);
		const before = binding?.selectors?.[field] ?? '';
		const result = await runAction('picker:start', { projectId, bindingId, field });
		if (result?.ok) {
			picking = { projectId, bindingId, field, before };
			flash(`Кликните элемент на странице для «${field}»`);
		}
		return;
	}
	if (action === 'pick-cancel') {
		await runAction('picker:cancel', {});
		picking = null;
		render();
		return;
	}
	if (action === 'model-add') {
		await patchSettings((s) => {
			s.models = [...(s.models ?? []), normalizeModel({ name: 'Новая модель', modelId: '', enabled: true })];
		});
		return;
	}
	if (action === 'model-delete') {
		if (!confirm('Удалить модель из настроек?')) return;
		await patchSettings((s) => {
			s.models = (s.models ?? []).filter((_, index) => index !== Number(target.dataset.index));
		});
		return;
	}
	if (action === 'rule-add') {
		await patchSettings((s) => {
			s.orchestrator.rules = [...s.orchestrator.rules, normalizeRule({ name: 'Новое правило' })];
		});
		return;
	}
	if (action === 'rule-delete') {
		await patchSettings((s) => {
			s.orchestrator.rules = s.orchestrator.rules.filter((_, index) => index !== Number(target.dataset.index));
		});
		return;
	}
	if (action === 'copy-dictionary' || action === 'copy-orchestrator') {
		const text = action === 'copy-dictionary' ? COMMAND_DICTIONARY : orchestratorPrompt();
		try {
			await navigator.clipboard.writeText(text);
			flash('Скопировано в буфер');
		} catch {
			flash('Буфер обмена недоступен');
		}
		return;
	}
	if (action === 'send-prompt') {
		const index = Number(target.dataset.modelIndex);
		const model = state.settings.models?.[index];
		if (model) await sendSettingsProjectText(effectivePrompt(model));
		return;
	}
	if (action === 'send-orchestrator') {
		await sendSettingsProjectText(orchestratorPrompt());
		return;
	}
	if (action === 'history-count') {
		const keep = state.settings.history?.keep ?? 12;
		const result = await runAction('history:count', { projectId, bindingId, keep });
		if (result?.ok) {
			historyCounts = { ...historyCounts, [bindingId]: { user: result.user, assistant: result.assistant, total: result.total } };
			flash(`Сообщений: пользователь ${result.user}, ИИ ${result.assistant}`);
		}
		return;
	}
	if (action === 'history-trim') {
		const keep = state.settings.history?.keep ?? 12;
		if (!confirm(`Удалить из истории все сообщения, кроме последних ${keep}?`)) return;
		const result = await runAction('history:trim', { projectId, bindingId, keep });
		if (result?.ok) flash(`Удалено ${result.removed}, оставлено ${result.kept}`);
		return;
	}
	if (action === 'start') {
		const task = document.getElementById('first-task')?.value ?? firstTask;
		firstTask = '';
		await runAction('run:start', { projectId, task });
		return;
	}
	if (action === 'pause') {
		await runAction('run:pause', { projectId });
		return;
	}
	if (action === 'resume') {
		await runAction('run:resume', { projectId });
		return;
	}
	if (action === 'stop') {
		await runAction('run:stop', { projectId });
		return;
	}
	if (action === 'send-system') {
		const project = (state.projects ?? []).find((item) => item.id === projectId);
		const text = normalizeAgent(project?.agent).systemPrompt.trim();
		if (!text) {
			flash('Системный промпт пуст');
			return;
		}
		const result = await runAction('task:send', { projectId, text });
		if (result?.ok) flash('Системный промпт отправлен');
		return;
	}
	if (action === 'clear-log') {
		const runs = { ...state.runs, [projectId]: { ...runOf(projectId), log: [] } };
		await save({ runs });
		return;
	}
});

document.addEventListener('change', async (event) => {
	const input = event.target;
	if (input.id === 'import-file' && input.files?.[0]) {
		await importJson(input.files[0]);
		input.value = '';
		return;
	}
	const field = input.dataset?.field;
	if (!field) return;
	const projectId = input.dataset.id;

	if (field === 'ui.settingsProject') {
		settingsProjectId = input.value;
		render();
		return;
	}
	if (field === 'layout.width') {
		const width = Math.min(900, Math.max(300, Number(input.value) || 380));
		await setLayout({ width });
		return;
	}
	if (field === 'project.name') {
		await patchProject(projectId, { name: input.value.trim() || 'Новый проект' });
		return;
	}
	if (field === 'project.description') {
		await patchProject(projectId, { description: input.value.trim() });
		return;
	}
	if (field === 'agent.autoContinue') return patchAgent(projectId, { autoContinue: input.checked });
	if (field === 'agent.minDelay') return patchAgent(projectId, { minDelay: Math.max(0, Number(input.value) || 0) });
	if (field === 'agent.maxIterations') return patchAgent(projectId, { maxIterations: Math.max(1, Number(input.value) || 1) });
	if (field === 'agent.continuation') return patchAgent(projectId, { continuation: input.value });
	if (field === 'agent.systemPrompt') return patchAgent(projectId, { systemPrompt: input.value });
	if (field === 'agent.state') return patchAgent(projectId, { state: parseState(input.value) });
	if (field.startsWith('binding.')) {
		const key = field.split('.')[1];
		const list = bindingsOf(projectId).map((binding) =>
			binding.id === input.dataset.binding
				? { ...binding, selectors: { ...binding.selectors, [key]: input.value.trim() } }
				: binding
		);
		await save({ bindings: { ...state.bindings, [projectId]: list } });
		return;
	}
	if (field.startsWith('settings.')) {
		const path = field.slice('settings.'.length);
		const rolesMatch = path.match(/^models\.(\d+)\.rolesText$/);
		await patchSettings((s) => {
			if (rolesMatch) {
				const index = Number(rolesMatch[1]);
				if (s.models[index]) {
					s.models[index].roles = input.value
						.split(',')
						.map((item) => item.trim())
						.filter(Boolean);
				}
				return;
			}
			let value;
			if (input.type === 'checkbox') value = input.checked;
			else if (input.type === 'number') value = input.value === '' ? null : Number(input.value);
			else value = input.value;
			setByPath(s, path, value);
		});
		return;
	}
});

document.addEventListener('input', (event) => {
	const input = event.target;
	if (input.id === 'first-task') firstTask = input.value;
	if (input.dataset?.field === 'layout.width') {
		const label = document.getElementById('layout-width-val');
		if (label) label.textContent = `${input.value}px`;
	}
});

chrome.storage.onChanged.addListener((_changes, area) => {
	if (area === 'local') load();
});

setInterval(() => {
	updateTicker();
	const focused = document.activeElement?.tagName;
	if (focused === 'INPUT' || focused === 'TEXTAREA' || focused === 'SELECT') return;
	load();
}, 2500);

(async () => {
	await loadCatalog();
	await load();
})();

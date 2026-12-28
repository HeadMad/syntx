import {
	DEFAULT_AGENT,
	DEFAULT_ORCHESTRATOR_PROMPT,
	COMMAND_DICTIONARY,
	formatState,
	parseState
} from '../commands.js';
import { esc, icon, fmtTime, newId, normalizeUrl, normalizeLayout, setByPath } from './ui.js';
import { renderSettings } from './settings.js';
import { renderWizard, WIZARD_STEPS } from './wizard.js';
import { renderPrompts } from './prompts.js';
import { defaultDraft, newModule, archetypeById, projectPrompts, limitInfo } from './protocol.js';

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
let wizard = null;
let promptTab = 'start';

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
	const defaults = defaultDraft();
	const modules =
		Array.isArray(source.modules) && source.modules.length
			? source.modules.map((module) => ({
					id: String(module.id || newId('mod')),
					path: String(module.path ?? ''),
					archetypeId: String(module.archetypeId || 'web-pwa'),
					stack: Array.isArray(module.stack) ? module.stack.map(String) : [],
					lang: String(module.lang || 'JS')
				}))
			: [newModule('web-pwa')];
	const gh = source.github && typeof source.github === 'object' ? source.github : {};
	const pr = source.prompts && typeof source.prompts === 'object' ? source.prompts : {};
	return {
		id: String(source.id || newId('prj')),
		name: String(source.name ?? '').trim() || 'Новый проект',
		description: String(source.description ?? '').trim(),
		format: source.format === 'mono' ? 'mono' : 'single',
		rootName: String(source.rootName ?? 'syntx-toolkit'),
		modules,
		atomicArch: source.atomicArch !== false,
		rules: Array.isArray(source.rules) ? source.rules.map(String) : defaults.rules,
		memory: source.memory !== false,
		github: {
			enabled: gh.enabled !== false,
			repoUrl: String(gh.repoUrl ?? ''),
			branch: String(gh.branch ?? 'main'),
			tokenPath: String(gh.tokenPath ?? '/tmp/.gh_token'),
			pat: String(gh.pat ?? '')
		},
		prompts: {
			scenario: String(pr.scenario ?? defaults.scenario),
			task: String(pr.task ?? ''),
			entry: String(pr.entry ?? ''),
			startSkills: Array.isArray(pr.startSkills) ? pr.startSkills.map(String) : defaults.startSkills,
			startRules: Array.isArray(pr.startRules) ? pr.startRules.map(String) : defaults.startRules,
			commonSkills: Array.isArray(pr.commonSkills) ? pr.commonSkills.map(String) : [],
			modelId: String(pr.modelId ?? defaults.modelId),
			roleId: String(pr.roleId ?? defaults.roleId),
			modelSkills: Array.isArray(pr.modelSkills) ? pr.modelSkills.map(String) : defaults.modelSkills
		},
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

function normalizeSurface(value) {
	return value === 'column' ? 'column' : 'float';
}

function normalizeSettings(raw) {
	const source = raw && typeof raw === 'object' ? raw : {};
	const orch = source.orchestrator && typeof source.orchestrator === 'object' ? source.orchestrator : {};
	return {
		theme: source.theme === 'dark' ? 'dark' : 'light',
		// где живёт окно: 'column' — боковая колонка браузера, 'float' — окно-наплыв на странице.
		// Это единственный флаг режима: его пишет панель колонки при загрузке и фон по клику на иконку.
		surface: normalizeSurface(source.surface),
		// колонка запрошена, но ещё не открылась — её откроет клик по иконке расширения
		columnPending: source.columnPending === true,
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
	// embedded — iframe окна на странице (управляет content.js), side — колонка браузера (chrome.sidePanel)
	document.documentElement.dataset.surface = IS_EMBEDDED ? 'embedded' : 'side';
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
	const normalized = normalizeSettings(next);
	// геометрией и режимом окна (mode/side/snapped/docked/x/y/width/height) владеет content.js — берём свежие из storage
	try {
		const stored = await chrome.storage.local.get({ settings: {} });
		if (stored?.settings?.layout) normalized.layout = normalizeLayout(stored.settings.layout);
		if (stored?.settings?.surface) normalized.surface = normalizeSurface(stored.settings.surface);
		normalized.columnPending = stored?.settings?.columnPending === true;
	} catch {
		/* ignore */
	}
	state.settings = normalized;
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
	const theme = state.settings.theme;
	const layoutState = state.settings.layout ?? {};
	const side = layoutState.side === 'left' ? 'left' : 'right';
	// подсказка в меню: в окне на странице — как им пользоваться, в колонке — как из неё выйти
	const menuHint = IS_EMBEDDED
		? `По умолчанию — свободное перетаскиваемое окно на странице (за шапку, размер — за грани). Примагнитили к краю — стало сайдбаром-наплывом. Кнопка ${icon('dock_to_right', 14)} в шапке переносит окно в боковую колонку браузера — окно браузера делится на две части.`
		: 'Окно живёт в боковой колонке браузера. Вернуть его на страницу — закройте колонку крестиком в её нативной шапке, затем кликните по иконке расширения.';
	const menu = menuOpen
		? `<div class="menu-panel" role="menu">
				<div class="menu-label">Окно расширения</div>
				<div class="hint menu-hint">${menuHint}</div>
				<div class="menu-sep"></div>
				<button class="menu-item" role="menuitem" data-action="open-settings">
					${icon('settings', 20)}
					<span class="grow">Настройки</span>
					${icon('chevron_right', 18)}
				</button>
				<button class="menu-item" role="menuitemcheckbox" aria-checked="${theme === 'dark'}" data-action="toggle-theme">
					${icon(theme === 'dark' ? 'dark_mode' : 'light_mode', 20)}
					<span class="grow">Тёмная тема</span>
					<span class="switch ${theme === 'dark' ? 'on' : ''}"></span>
				</button>
			</div>`
		: '';
	// кнопка есть только в окне на странице — и у плавающего окна, и у наплывающего сайдбара:
	// выносит окно в боковую колонку браузера (chrome.sidePanel — окно браузера делится на две части).
	// В самой колонке кнопки нет: из колонки выходят, закрыв её крестиком в нативной шапке панели.
	const dockBtn = IS_EMBEDDED
		? `<button class="btn ghost icon" data-action="panel-dock"
				aria-pressed="false"
				title="Открыть в боковой колонке браузера">${icon(side === 'left' ? 'dock_to_left' : 'dock_to_right', 20)}</button>`
		: '';
	const closeTitle = 'Закрыть окно';

	return `
		<header class="top">
			<div class="brand">
				<span class="logo" aria-hidden="true">S</span>
				<span class="brand-text">
					<span class="brand-name" style="display:block">SYNTAX</span>
					<span class="brand-tag">ai toolkit · extension</span>
				</span>
			</div>
			<div class="head-actions">
				${dockBtn}
				<button class="btn ghost icon ${menuOpen ? 'active' : ''}" data-action="toggle-menu" aria-haspopup="menu" aria-expanded="${menuOpen}" title="Меню">${icon('more_vert', 20)}</button>
				${IS_EMBEDDED ? `<button class="btn ghost icon" data-action="panel-close" title="${closeTitle}">${icon('close', 20)}</button>` : ''}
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
				3. Селекторы, модели, промпты и оркестратор настраиваются в меню ${icon('more_vert', 14)} «Настройки».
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

		${renderPrompts({ project, tab: promptTab, prompts: projectPrompts(project) })}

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
function renderColumnStub(app) {
	app.innerHTML = `
		<main class="content">
			<div class="card">
				<div class="head-row"><h2>Окно открыто на странице</h2></div>
				<div class="hint">
					Расширение работает плавающим окном на вкладке — эта колонка не используется.
					Вернуть интерфейс сюда или закрыть колонку.
				</div>
				<div class="row">
					<button class="btn primary" data-action="column-claim">Вернуть в колонку</button>
					<button class="btn" data-action="panel-close">Закрыть колонку</button>
				</div>
			</div>
		</main>`;
}

function render() {
	const app = document.getElementById('app');
	if (!app) return;
	// окно вернулось на страницу — колонка не должна показывать вторую копию интерфейса,
	// даже если браузер оставил панель открытой
	if (!IS_EMBEDDED && state.settings?.surface === 'float') {
		renderColumnStub(app);
		return;
	}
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
	} else if (view.name === 'wizard' && wizard) body = renderWizard({ draft: wizard.draft, step: wizard.step });
	else if (view.name === 'project') body = renderProjectView();
	else body = renderListView();

	app.innerHTML = `
		${renderHeader()}
		<main class="content">${body}</main>
		${message ? `<div class="toast">${esc(message)}</div>` : ''}
	`;
	updateTicker();
	postPanelMetrics();
	updateScrollThumb(false);
}

// ---------- исчезающий скроллбар: не занимает место в макете ----------
let scrollThumb = null;
let scrollFade = null;
let scrollDrag = null;

function scrollMetrics() {
	const scroller = document.scrollingElement ?? document.documentElement;
	const track = scroller.clientHeight;
	const total = scroller.scrollHeight;
	if (total <= track + 1) return null;
	const thumb = Math.max(28, Math.round((track / total) * track));
	const max = total - track;
	return { scroller, track, thumb, max, top: Math.round((scroller.scrollTop / max) * (track - thumb)) };
}

function updateScrollThumb(show = true) {
	if (!scrollThumb) {
		if (!show) return;
		const info = scrollMetrics();
		if (!info) return;
		scrollThumb = document.createElement('div');
		scrollThumb.className = 'scroll-thumb';
		scrollThumb.setAttribute('aria-hidden', 'true');
		scrollThumb.addEventListener('pointerdown', (event) => {
			const info = scrollMetrics();
			if (!info) return;
			event.preventDefault();
			scrollThumb.setPointerCapture(event.pointerId);
			scrollDrag = { startY: event.clientY, startTop: info.scroller.scrollTop, max: info.max, span: info.track - info.thumb };
			scrollThumb.classList.add('dragging');
		});
		scrollThumb.addEventListener('pointermove', (event) => {
			if (!scrollDrag) return;
			const info = scrollMetrics();
			if (!info) return;
			const ratio = scrollDrag.span > 0 ? (event.clientY - scrollDrag.startY) / scrollDrag.span : 0;
			info.scroller.scrollTop = scrollDrag.startTop + ratio * scrollDrag.max;
		});
		const stop = () => {
			scrollDrag = null;
			scrollThumb?.classList.remove('dragging');
		};
		scrollThumb.addEventListener('pointerup', stop);
		scrollThumb.addEventListener('pointercancel', stop);
		document.documentElement.appendChild(scrollThumb);
	}
	const info = scrollMetrics();
	if (!info) {
		scrollThumb.classList.remove('visible');
		return;
	}
	scrollThumb.style.height = `${info.thumb}px`;
	scrollThumb.style.transform = `translateY(${info.top}px)`;
	if (!show) return;
	scrollThumb.classList.add('visible');
	clearTimeout(scrollFade);
	scrollFade = setTimeout(() => scrollThumb?.classList.remove('visible'), 900);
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

function startWizard() {
	wizard = { step: 0, draft: defaultDraft() };
	view = { name: 'wizard', projectId: null };
	render();
}

async function finishWizard() {
	if (!wizard) return;
	const d = wizard.draft;
	const project = normalizeProject({
		name: d.name.trim() || 'Новый проект',
		description: d.description.trim(),
		format: d.format,
		rootName: d.rootName,
		modules: d.modules,
		atomicArch: d.atomicArch,
		rules: d.rules,
		memory: d.memory,
		github: d.github,
		prompts: {
			scenario: d.scenario,
			task: d.task,
			entry: d.entry,
			startSkills: d.startSkills,
			startRules: d.startRules,
			commonSkills: d.commonSkills,
			modelId: d.modelId,
			roleId: d.roleId,
			modelSkills: d.modelSkills
		}
	});
	const projects = [project, ...(state.projects ?? [])];
	state = { ...state, projects };
	wizard = null;
	promptTab = 'start';
	view = { name: 'project', projectId: project.id };
	render();
	await save({ projects });
	flash(`Проект «${project.name}» создан — промпты готовы`);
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

/** Команды content.js (родителю iframe): закрыть окно, встроить в страницу, размеры шапки. */
function postToPanel(payload) {
	if (!IS_EMBEDDED || window.parent === window) return;
	window.parent.postMessage({ source: 'syntx-panel', ...payload }, '*');
}

function postPanelMetrics() {
	if (!IS_EMBEDDED || window.parent === window) return;
	const actions = document.querySelector('.head-actions');
	const header = document.querySelector('header.top');
	if (!actions || !header) return;
	const actionsRect = actions.getBoundingClientRect();
	const headerRect = header.getBoundingClientRect();
	postToPanel({
		type: 'metrics',
		headerRight: Math.ceil(window.innerWidth - actionsRect.left + 6),
		headerHeight: Math.ceil(headerRect.height)
	});
}

// Окно браузера знаем заранее: chrome.sidePanel.open() должен уйти в том же тике, что и клик.
let browserWindowId = null;

async function resolveBrowserWindow() {
	try {
		const win = await chrome.windows.getCurrent();
		if (win?.id) browserWindowId = win.id;
	} catch {
		/* ignore */
	}
}

/** Панель колонки могла быть выключена для вкладки (так её закрывают) — включаем заранее. */
async function enableColumnForTab() {
	try {
		const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
		const tabId = tabs?.[0]?.id;
		if (tabId) await chrome.sidePanel?.setOptions?.({ tabId, enabled: true });
	} catch {
		/* ignore */
	}
}

/**
 * Вынести окно в боковую колонку браузера (chrome.sidePanel): окно браузера делится на две части,
 * во второй живёт расширение.
 */
async function openBrowserColumn() {
	// ВАЖНО: между кликом и chrome.sidePanel.open() не должно быть ни одного await —
	// Chrome разрешает открыть колонку только внутри жеста пользователя.
	let request = null;
	if (chrome.sidePanel?.open && browserWindowId) {
		try {
			request = chrome.sidePanel.open({ windowId: browserWindowId });
		} catch {
			request = null;
		}
	}
	let opened = false;
	if (request) {
		try {
			await request;
			opened = true;
		} catch {
			opened = false;
		}
	}
	// жест не дошёл: фон запомнит намерение (окно на странице останется на месте),
	// а колонку откроет клик по иконке расширения — там жест есть всегда.
	const res = await chrome.runtime.sendMessage({ type: 'ui:action', action: 'panel:open-side', opened }).catch(() => null);
	if (res?.ok === false) flash(res.error || 'Не удалось открыть колонку');
	if (res?.pending) flash('Колонка откроется по клику на иконку расширения');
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
		if (IS_EMBEDDED) {
			postToPanel({ type: 'close' });
			runAction('panel:close').catch(() => {});
		} else {
			runAction('panel:close-side').catch(() => {});
		}
		return;
	}
	if (action === 'panel-dock') {
		if (!IS_EMBEDDED) {
			// из боковой колонки браузера — обратно на страницу окном-наплывом
			runAction('panel:undock', { mode: 'sidebar' }).catch(() => {});
			return;
		}
		openBrowserColumn().catch(() => {});
		return;
	}
	if (action === 'column-claim') {
		await claimColumn(true);
		await load();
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
		startWizard();
		return;
	}
	if (action === 'wizard-cancel') {
		wizard = null;
		view = { name: 'list', projectId: null };
		render();
		return;
	}
	if (action === 'wizard-next') {
		if (wizard) wizard.step = Math.min(WIZARD_STEPS.length - 1, wizard.step + 1);
		render();
		return;
	}
	if (action === 'wizard-prev') {
		if (wizard) wizard.step = Math.max(0, wizard.step - 1);
		render();
		return;
	}
	if (action === 'wizard-finish') {
		await finishWizard();
		return;
	}
	if (action === 'wizard-format') {
		if (wizard) {
			wizard.draft.format = target.dataset.value === 'mono' ? 'mono' : 'single';
			if (wizard.draft.format === 'mono' && wizard.draft.modules.length < 2) {
				wizard.draft.modules.push(newModule('web-pwa', 'apps/app'));
			}
		}
		render();
		return;
	}
	if (action === 'wizard-module-add') {
		if (wizard) wizard.draft.modules.push(newModule('web-pwa', ''));
		render();
		return;
	}
	if (action === 'wizard-module-remove') {
		if (wizard && wizard.draft.modules.length > 1) {
			wizard.draft.modules = wizard.draft.modules.filter((item) => item.id !== target.dataset.mod);
		}
		render();
		return;
	}
	if (action === 'wizard-stack') {
		const module = wizard?.draft.modules.find((item) => item.id === target.dataset.mod);
		if (module) {
			const value = target.dataset.value;
			module.stack = module.stack.includes(value)
				? module.stack.filter((item) => item !== value)
				: [...module.stack, value];
		}
		render();
		return;
	}
	if (action === 'wizard-rule') {
		const value = target.dataset.value;
		if (wizard) {
			const rules = wizard.draft.rules ?? [];
			wizard.draft.rules = rules.includes(value) ? rules.filter((item) => item !== value) : [...rules, value];
		}
		render();
		return;
	}
	if (action === 'prompt-tab') {
		promptTab = target.dataset.tab || 'start';
		render();
		return;
	}
	if (action === 'prompt-skill') {
		const project = activeProject();
		if (!project) return;
		const group = target.dataset.group || 'startSkills';
		const value = target.dataset.value;
		const current = project.prompts?.[group] ?? [];
		const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
		await patchProject(project.id, { prompts: { ...(project.prompts ?? {}), [group]: next } });
		render();
		return;
	}
	if (action === 'copy-prompt') {
		const project = activeProject();
		if (!project) return;
		const text = projectPrompts(project)[target.dataset.kind] ?? '';
		try {
			await navigator.clipboard.writeText(text);
			flash('Промпт скопирован');
		} catch {
			flash('Не удалось скопировать — выделите текст вручную');
		}
		return;
	}
	if (action === 'apply-prompt') {
		const project = activeProject();
		if (!project) return;
		const kind = target.dataset.kind || 'start';
		const prompts = projectPrompts(project);
		const text = kind === 'start' ? prompts.start : prompts[target.dataset.scope === 'model' ? 'model' : 'common'];
		const result = await runAction('prompt:apply', { kind, scope: target.dataset.scope, text });
		flash(result?.ok ? 'Промпт вставлен на страницу Syntx' : result?.error || 'Не удалось вставить промпт');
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
	const wiz = input.dataset?.wiz;
	if (wiz) {
		if (!wizard) return;
		const d = wizard.draft;
		const key = wiz.split('.')[1];
		if (wiz === 'name') d.name = input.value.trim();
		else if (wiz === 'description') d.description = input.value.trim();
		else if (wiz === 'rootName') d.rootName = input.value.trim();
		else if (wiz === 'atomicArch') {
			d.atomicArch = input.checked;
			render();
		} else if (wiz === 'memory') d.memory = input.checked;
		else if (wiz === 'github.enabled') {
			d.github.enabled = input.checked;
			render();
		} else if (wiz.startsWith('github.')) d.github[key] = input.value.trim();
		else if (wiz.startsWith('module.')) {
			const module = d.modules.find((item) => item.id === input.dataset.mod);
			if (!module) return;
			if (key === 'archetype') {
				const archetype = archetypeById(input.value);
				module.archetypeId = input.value;
				module.stack = archetype ? [...archetype.stack] : [];
				module.lang = archetype?.lang ?? module.lang;
				render();
			} else if (key === 'path') module.path = input.value.trim();
			else if (key === 'lang') module.lang = input.value;
		}
		return;
	}
	const pfield = input.dataset?.pfield;
	if (pfield) {
		const project = activeProject();
		if (!project) return;
		const key = pfield.split('.')[1];
		await patchProject(project.id, { prompts: { ...(project.prompts ?? {}), [key]: input.value.trim() } });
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
});

window.addEventListener('scroll', () => updateScrollThumb(true), { passive: true });
window.addEventListener('resize', () => updateScrollThumb(false));

chrome.storage.onChanged.addListener((_changes, area) => {
	if (area === 'local') load();
});

setInterval(() => {
	updateTicker();
	const focused = document.activeElement?.tagName;
	if (focused === 'INPUT' || focused === 'TEXTAREA' || focused === 'SELECT') return;
	load();
}, 2500);

// ---------- связь с фоном: пока порт открыт, панель колонки жива ----------
// Фон по нему знает: панель открыта → окно живёт в колонке, на странице наплыва нет.
let panelPort = null;
let panelUnloading = false;

function connectPanelPort() {
	if (IS_EMBEDDED) return;
	try {
		panelPort = chrome.runtime.connect({ name: 'syntx-sidepanel' });
		panelPort.onDisconnect.addListener(() => {
			panelPort = null;
			if (panelUnloading) return;
			// фоновый движок перезапустился — переподключаемся, страница ещё жива
			setTimeout(() => {
				if (!panelPort && !panelUnloading) connectPanelPort();
			}, 500);
		});
	} catch {
		panelPort = null;
	}
}

window.addEventListener('pagehide', () => {
	panelUnloading = true;
	try {
		panelPort?.disconnect();
	} catch {
		/* ignore */
	}
});

// ---------- колонка браузера: режим «окно в колонке» ----------
// Панель колонки при загрузке сама пишет surface='column' в storage — окно-наплыв на странице
// исчезает сразу, без участия фона. Пока колонка активна, она раз в 2 с ставит отметку panelPingAt.
let columnClaimed = false;
let columnPingTimer = null;

async function claimColumn(force = false) {
	if (IS_EMBEDDED) return;
	if (columnClaimed && !force) return;
	columnClaimed = true;
	try {
		const stored = await chrome.storage.local.get({ settings: {} });
		const settings = { ...(stored.settings ?? {}) };
		settings.surface = 'column';
		settings.columnPending = false;
		settings.layout = normalizeLayout({ ...normalizeLayout(settings.layout), mode: 'sidebar', docked: true, panelOpen: false });
		await chrome.storage.local.set({ settings, panelPingAt: Date.now() });
	} catch {
		/* ignore */
	}
	if (!columnPingTimer) columnPingTimer = setInterval(pingColumn, 2000);
}

async function pingColumn() {
	if (IS_EMBEDDED) return;
	// окно вернулось на страницу — колонка молчит и показывает заглушку
	if (state.settings?.surface !== 'column') return;
	try {
		await chrome.storage.local.set({ panelPingAt: Date.now() });
	} catch {
		/* ignore */
	}
}

(async () => {
	await loadCatalog();
	if (!IS_EMBEDDED) await claimColumn();
	await load();
	if (IS_EMBEDDED) {
		// окно на странице: к моменту клика по кнопке «в колонку» уже
		// знаем окно браузера и панель включена для вкладки (чтобы не делать await перед open)
		resolveBrowserWindow();
		enableColumnForTab();
	}
	if (!IS_EMBEDDED) {
		// порт — чтобы фон знал, что панель жива; режим к этому моменту уже в storage
		connectPanelPort();
		await chrome.runtime.sendMessage({ type: 'ui:action', action: 'panel:ready' }).catch(() => null);
	}
})();

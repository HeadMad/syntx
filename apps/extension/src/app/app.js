import { DEFAULT_AGENT, formatState, parseState } from '../commands.js';

const ARCHETYPE_ICONS = {
	'web-pwa': '🌐',
	'mobile-capacitor': '📱',
	tma: '✈️',
	'tg-bot': '🤖',
	'backend-api': '🛠️',
	'lib-cli': '📦',
	custom: '⌨️'
};

const DEFAULTS = { projects: [], bindings: {}, runs: {}, settings: { theme: 'light' } };

let state = structuredClone(DEFAULTS);
let view = { name: 'list', projectId: null };
let message = '';
let messageTimer = null;
let newProjectName = '';
let firstTask = '';

const esc = (value) =>
	String(value ?? '')
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');

const fmtTime = (ts) => (ts ? new Date(ts).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

function flash(text) {
	message = text;
	clearTimeout(messageTimer);
	messageTimer = setTimeout(() => {
		message = '';
		render();
	}, 2600);
	render();
}

function normalizeUrl(url) {
	try {
		const parsed = new URL(url);
		const path = parsed.pathname.replace(/\/+$/, '');
		return `${parsed.origin}${path || '/'}`;
	} catch {
		return '';
	}
}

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

async function load() {
	state = await chrome.storage.local.get(DEFAULTS);
	applyTheme();
	render();
}

function applyTheme() {
	const theme = state.settings?.theme === 'dark' ? 'dark' : 'light';
	document.documentElement.dataset.theme = theme;
}

async function save(patch) {
	await chrome.storage.local.set(patch);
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
	const format = project.format === 'mono' ? `моно · ${project.modules?.length ?? 0} мод.` : 'одиночный';
	return format;
}

function render() {
	const app = document.getElementById('app');
	if (!app) return;
	const body = view.name === 'project' ? renderProjectView() : renderListView();
	app.innerHTML = `
		<header class="top">
			<div class="brand">
				<span class="logo" aria-hidden="true">S</span>
				<span>
					<span class="brand-name" style="display:block">SYNTAX</span>
					<span class="brand-tag">ai toolkit · extension</span>
				</span>
			</div>
			<button class="btn ghost icon" data-action="toggle-theme" title="Сменить тему">${state.settings?.theme === 'dark' ? '☀️' : '🌙'}</button>
		</header>
		<main class="content">${body}</main>
		${message ? `<div class="toast">${esc(message)}</div>` : ''}
	`;
	updateTicker();
}

function renderListView() {
	const projects = state.projects ?? [];
	return `
		<div class="row">
			<button class="btn primary" data-action="create-project">＋ Новый проект</button>
			<button class="btn" data-action="import-click">Импортировать JSON</button>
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
								const icon = ARCHETYPE_ICONS[project.modules?.[0]?.archetypeId] ?? '📁';
								return `<button class="item" data-action="open-project" data-id="${esc(project.id)}">
									<span class="item-icon">${icon}</span>
									<span class="item-text">
										<strong>${esc(project.name)}</strong>
										<span>${esc(projectSummary(project))} · страниц: ${bindings} · изм. ${esc(fmtTime(project.updatedAt))}${status}</span>
									</span>
									<span>›</span>
								</button>`;
							})
							.join('')}
					</div>`
				: `<div class="card"><div class="empty">Проектов пока нет. Создайте новый или импортируйте JSON-конфиг из PWA-мастера.</div></div>`
		}
		<div class="card">
			<div class="head-row"><h2>Как это работает</h2></div>
			<div class="hint">
				1. Привяжите проект к странице чата — расширение цепляется к полю ввода и ответам на этой странице.<br />
				2. В конце ответа нейросеть пишет блок <span class="mono">\`\`\`syntx</span> с командой <span class="mono">next</span> — расширение само отправит следующий шаг.<br />
				3. Один проект можно привязать к нескольким страницам: команда <span class="mono">open</span> и повторная привязка позволяют продолжать цикл на другой вкладке.
			</div>
		</div>
	`;
}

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
			<button class="btn" data-action="back">← Проекты</button>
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
				<button class="btn danger" data-action="delete-project" data-id="${esc(project.id)}">Удалить</button>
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
											<details>
												<summary>Селекторы страницы</summary>
												<div class="field" style="margin-top:8px">
													<span class="label">Поле ввода</span>
													<input class="input" placeholder="textarea, [contenteditable], .input" data-field="binding.input" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}" value="${esc(binding.selectors?.input ?? '')}" />
												</div>
												<div class="field" style="margin-top:8px">
													<span class="label">Кнопка отправки</span>
													<input class="input" placeholder="button[type=submit]" data-field="binding.send" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}" value="${esc(binding.selectors?.send ?? '')}" />
												</div>
												<div class="field" style="margin-top:8px">
													<span class="label">Сообщения ассистента</span>
													<input class="input" placeholder=".message.assistant" data-field="binding.message" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}" value="${esc(binding.selectors?.message ?? '')}" />
												</div>
											</details>
										</span>
										<span class="row" style="flex-direction:column;align-items:stretch">
											<button class="btn" data-action="open-binding" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">Открыть</button>
											<button class="btn" data-action="test-binding" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">Проверить</button>
											<button class="btn danger" data-action="unbind" data-id="${esc(project.id)}" data-binding="${esc(binding.id)}">Отвязать</button>
										</span>
									</div>`
								)
								.join('')}
						</div>`
					: `<div class="hint">Страниц пока нет — откройте вкладку с чатом и нажмите «Привязать текущую страницу».</div>`
			}
			<button class="add-own" data-action="bind-current" data-id="${esc(project.id)}">＋ Привязать текущую страницу</button>
			<div class="hint">Проект можно привязать и к другой странице чата — просто откройте её и привяжите ещё раз. Пустые селекторы означают автоопределение поля ввода и кнопки отправки.</div>
		</section>

		<section class="card">
			<div class="head-row"><h2>Агент</h2></div>
			<label class="field">
				<span class="label">Первая задача</span>
				<textarea class="textarea" id="first-task" rows="3" placeholder="Например: продолжи проект с шага из .ai/STATE.md">${esc(firstTask)}</textarea>
			</label>
			<div class="row">
				<button class="btn primary" data-action="start" data-id="${esc(project.id)}">▶ Старт</button>
				<button class="btn" data-action="pause" data-id="${esc(project.id)}">⏸ Пауза</button>
				<button class="btn" data-action="resume" data-id="${esc(project.id)}">Продолжить</button>
				<button class="btn danger" data-action="stop" data-id="${esc(project.id)}">■ Стоп</button>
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
			<button class="btn" data-action="send-system" data-id="${esc(project.id)}">Отправить системный промпт в чат</button>
			<div class="hint">
				Команды из ответа: <span class="mono">next</span> — следующая задача, <span class="mono">queue</span> — пачка задач, <span class="mono">wait</span> — пауза, <span class="mono">set</span> — состояние, <span class="mono">open</span> — другая страница, <span class="mono">notify</span> — уведомление, <span class="mono">stop</span> — конец работы.
			</div>
		</section>

		<section class="card">
			<div class="head-row">
				<h2>Журнал</h2>
				<button class="btn ghost" data-action="clear-log" data-id="${esc(project.id)}">Очистить</button>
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
		</section>
	`;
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
	return save({ projects });
}

function patchAgent(projectId, patch) {
	const project = activeProject();
	if (!project) return;
	const agent = { ...normalizeAgent(project.agent), ...patch };
	return patchProject(projectId, { agent });
}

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
		selectors: { input: '', send: '', message: '' },
		createdAt: Date.now(),
		lastSeenAt: Date.now()
	};
	await save({ bindings: { ...state.bindings, [projectId]: [...list, binding] } });
	chrome.tabs.sendMessage(tab.id, { type: 'content:refresh' }).catch(() => {});
	flash('Страница привязана');
}

async function unbind(projectId, bindingId) {
	const list = bindingsOf(projectId).filter((binding) => binding.id !== bindingId);
	await save({ bindings: { ...state.bindings, [projectId]: list } });
	flash('Страница отвязана');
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

async function testBinding(projectId, bindingId) {
	const result = await chrome.runtime.sendMessage({ type: 'ui:action', action: 'binding:test', projectId, bindingId });
	flash(result?.ok ? 'Страница отвечает, поле ввода найдено' : result?.error || 'Страница не отвечает');
}

async function runAction(action, extra = {}) {
	const result = await chrome.runtime.sendMessage({ type: 'ui:action', action, ...extra });
	if (result?.ok === false) flash(result.error || 'Ошибка');
	return result;
}

document.addEventListener('click', async (event) => {
	const target = event.target.closest('[data-action]');
	if (!target) return;
	const action = target.dataset.action;
	const projectId = target.dataset.id;
	const bindingId = target.dataset.binding;
	if (action === 'toggle-theme') {
		const theme = state.settings?.theme === 'dark' ? 'light' : 'dark';
		await save({ settings: { ...state.settings, theme } });
		applyTheme();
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
		await unbind(projectId, bindingId);
		return;
	}
	if (action === 'open-binding') {
		const binding = bindingsOf(projectId).find((item) => item.id === bindingId);
		if (binding) await openBinding(binding);
		return;
	}
	if (action === 'test-binding') {
		await testBinding(projectId, bindingId);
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
		const project = activeProject();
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
	if (field === 'project.name') await patchProject(projectId, { name: input.value.trim() || 'Новый проект' });
	else if (field === 'project.description') await patchProject(projectId, { description: input.value.trim() });
	else if (field === 'agent.autoContinue') await patchAgent(projectId, { autoContinue: input.checked });
	else if (field === 'agent.minDelay') await patchAgent(projectId, { minDelay: Math.max(0, Number(input.value) || 0) });
	else if (field === 'agent.maxIterations') await patchAgent(projectId, { maxIterations: Math.max(1, Number(input.value) || 1) });
	else if (field === 'agent.continuation') await patchAgent(projectId, { continuation: input.value });
	else if (field === 'agent.systemPrompt') await patchAgent(projectId, { systemPrompt: input.value });
	else if (field === 'agent.state') await patchAgent(projectId, { state: parseState(input.value) });
	else if (field.startsWith('binding.')) {
		const key = field.split('.')[1];
		const list = bindingsOf(projectId).map((binding) =>
			binding.id === input.dataset.binding
				? { ...binding, selectors: { ...binding.selectors, [key]: input.value.trim() } }
				: binding
		);
		await save({ bindings: { ...state.bindings, [projectId]: list } });
	}
});

document.addEventListener('input', (event) => {
	if (event.target.id === 'first-task') firstTask = event.target.value;
});

chrome.storage.onChanged.addListener((_changes, area) => {
	if (area === 'local') load();
});

setInterval(() => {
	updateTicker();
	const focused = document.activeElement?.tagName;
	if (focused === 'INPUT' || focused === 'TEXTAREA') return;
	load();
}, 2000);

load();

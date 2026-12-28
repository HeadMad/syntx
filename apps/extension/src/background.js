/**
 * Фоновый движок расширения:
 * — привязки проектов к страницам чата;
 * — разбор команд из ответов нейросети;
 * — бесконечный цикл: очередь задач, задержки, состояние агента.
 */
import { parseCommands, composeTaskText, DEFAULT_AGENT, MAX_LOG } from './commands.js';
import { SELECTOR_KEYS, withSelectorDefaults } from './selectors.js';

const STORE_DEFAULTS = { projects: [], bindings: {}, runs: {}, settings: { theme: 'light' } };
const ALARM = 'syntx-pump';
const MIN_PANEL_W = 320;
const MIN_PANEL_H = 360;

const clampNum = (value, min, max) => Math.min(Math.max(value, min), max);
const toInt = (value, fallback) =>
	value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? fallback : Math.round(Number(value));

/**
 * Геометрия и режим отображения:
 * x/y — угол во вьюпорте, width/height — размеры плавающего окна,
 * mode — 'window' (окно на странице) | 'sidebar' (сайдбар), side — сторона сайдбара,
 * snapped — 'left' | 'right' (наплыв к краю), docked — окно вынесено в боковую колонку браузера (chrome.sidePanel), на странице его нет,
 * panelOpen — окно на странице открыто.
 */
function normalizeLayout(raw) {
	const value = raw && typeof raw === 'object' ? raw : {};
	const legacyMode = !('snapped' in value) && ['popup', 'side', 'embedded'].includes(value.mode) ? value.mode : null;
	let snapped = value.snapped === 'left' || value.snapped === 'right' ? value.snapped : null;
	let mode = value.mode === 'sidebar' || value.mode === 'window' ? value.mode : null;
	let side = value.side === 'left' || value.side === 'right' ? value.side : null;
	if (legacyMode) {
		mode = legacyMode === 'embedded' ? 'sidebar' : 'window';
		if (legacyMode === 'embedded' && (value.side === 'left' || value.side === 'right')) snapped = value.side;
	}
	if (!mode) mode = snapped ? 'sidebar' : 'window';
	side = side ?? snapped ?? 'right';
	snapped = mode === 'sidebar' ? snapped ?? side : null;
	return {
		x: toInt(value.x, null),
		y: toInt(value.y, null),
		width: clampNum(toInt(value.width, legacyMode === 'popup' ? 400 : 420), MIN_PANEL_W, 1600),
		height: clampNum(toInt(value.height, 620), MIN_PANEL_H, 4000),
		mode,
		side,
		snapped,
		docked: mode === 'sidebar' && Boolean(snapped) && value.docked === true,
		panelOpen: legacyMode ? legacyMode === 'embedded' && value.panelOpen === true : value.panelOpen === true,
		page: String(value.page ?? '')
	};
}

/**
 * Боковая колонка браузера (chrome.sidePanel): окно браузера делится на две части.
 * Открыть можно только в ответ на жест пользователя: из фрейма расширения (app.js) или по клику на иконку.
 */
async function openSidePanel(sender) {
	const tab = sender?.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
	const windowId = tab?.windowId;
	if (!windowId) return { ok: false, error: 'Окно браузера не найдено' };
	// chrome.sidePanel.open() открывает колонку только в жесте пользователя, поэтому зовём его
	// первым же действием: никаких await до него (иначе Chrome молча откажет).
	let request = null;
	try {
		// панель могла быть выключена для вкладки (так её закрывают) — включаем, не дожидаясь ответа
		if (tab?.id) chrome.sidePanel.setOptions({ tabId: tab.id, enabled: true }).catch(() => {});
		request = chrome.sidePanel.open({ windowId });
	} catch (error) {
		return { ok: false, error: String(error?.message ?? 'Не удалось открыть боковую колонку браузера') };
	}
	try {
		await request;
	} catch (error) {
		return { ok: false, error: String(error?.message ?? 'Не удалось открыть боковую колонку браузера') };
	}
	return { ok: true, tabId: tab.id ?? null };
}

/** Закрыть колонку браузера (chrome.sidePanel), если она открыта. */
async function closeSidePanel(sender) {
	const tab = sender?.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
	try {
		if (typeof chrome.sidePanel?.close === 'function') {
			await chrome.sidePanel.close(tab?.id ? { tabId: tab.id } : { windowId: tab?.windowId });
			return;
		}
	} catch {
		/* ignore */
	}
	try {
		// приём для Chrome без sidePanel.close(): выключаем панель для вкладки — открытая панель закрывается.
		// Включаем обратно с задержкой (мгновенное enabled:true не даёт ей закрыться), иначе колонку
		// потом не открыть из окна на странице: выключенную панель open() не поднимает.
		if (tab?.id) {
			await chrome.sidePanel.setOptions({ tabId: tab.id, enabled: false });
			setTimeout(() => {
				chrome.sidePanel.setOptions({ tabId: tab.id, enabled: true }).catch(() => {});
			}, 800);
		}
	} catch {
		/* ignore */
	}
}

/** Пересобрать все вкладки: пусть content.js перечитает layout и приведёт страницу в соответствие. */
async function refreshAllTabs() {
	try {
		const tabs = await chrome.tabs.query({});
		await Promise.all(
			tabs.map((tab) => (tab?.id ? chrome.tabs.sendMessage(tab.id, { type: 'content:refresh' }).catch(() => {}) : null))
		);
	} catch {
		/* ignore */
	}
}

/** У старых установок мог остаться popup или side panel — выключаем их: остаётся только окно на странице. */
async function disableLegacySurfaces() {
	try {
		await chrome.action.setPopup({ popup: '' });
	} catch {
		/* ignore */
	}
	try {
		await chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: false });
	} catch {
		/* ignore */
	}
}
const TASK_REMINDER =
	'В конце ответа добавь блок ```syntx``` с JSON-командой: `{"cmd":"next","task":"...","delay":15}` — или `{"cmd":"stop","reason":"..."}`, если работа завершена.';

const timers = new Map();
let chain = Promise.resolve();

/** Последовательное выполнение операций: исключает гонки за storage. */
function serial(task) {
	const next = chain.then(task, task);
	chain = next.then(
		() => {},
		() => {}
	);
	return next;
}

const read = () => chrome.storage.local.get(STORE_DEFAULTS);
const write = (patch) => chrome.storage.local.set(patch);

// Последний известный снимок storage: клик по иконке должен решать без await —
// chrome.sidePanel.open() открывает колонку только в жесте пользователя, а любой await его теряет.
let cachedState = null;
chrome.storage.onChanged.addListener((changes, area) => {
	if (area !== 'local' || !cachedState) return;
	if (changes.settings) cachedState = { ...cachedState, settings: changes.settings.newValue ?? {} };
	if (changes.panelPingAt) cachedState = { ...cachedState, panelPingAt: changes.panelPingAt.newValue ?? 0 };
});
read()
	.then((state) => {
		cachedState = state;
	})
	.catch(() => {});

/** Панель колонки жива: порт подключён или свежая отметка panelPingAt (переживает перезапуск фона). */
function panelAliveOf(state) {
	if (sidePanelAlive) return true;
	const at = Number(state?.panelPingAt ?? 0);
	return at > 0 && Date.now() - at < 6000;
}

// Панель боковой колонки (страница расширения в chrome.sidePanel) держит порт с фоном:
// порт есть — панель открыта, порта нет — закрыта (в т.ч. нативным крестиком).
let sidePanelAlive = false;
let sidePanelPort = null;

chrome.runtime.onConnect.addListener((port) => {
	if (port?.name !== 'syntx-sidepanel') return;
	sidePanelAlive = true;
	sidePanelPort = port;
	port.onDisconnect.addListener(() => {
		if (sidePanelPort === port) {
			sidePanelAlive = false;
			sidePanelPort = null;
		}
		serial(() => syncSidePanelClosed()).catch(() => {});
	});
	serial(() => syncSidePanelOpened()).catch(() => {});
});

/**
 * Где живёт окно: 'column' — боковая колонка браузера, 'float' — окно-наплыв на странице.
 * Это единственный источник правды о режиме — не зависит от того, знает ли фон о панели.
 */
function surfaceOf(settings) {
	if (settings?.surface === 'column' || settings?.surface === 'float') return settings.surface;
	return normalizeLayout(settings?.layout).docked ? 'column' : 'float';
}

/** Панель загружена (или переподключилась): окно живёт в колонке, на страницах его быть не должно. */
async function syncSidePanelOpened() {
	const state = await read();
	// пользователь уже вернул окно на страницу — колонка показывает заглушку, режим не трогаем
	if (state.settings?.surface === 'float') return;
	const layout = normalizeLayout(state.settings?.layout);
	const side = layout.snapped ?? layout.side;
	const changed =
		state.settings?.surface !== 'column' ||
		state.settings?.columnPending === true ||
		!layout.docked ||
		layout.panelOpen ||
		layout.mode !== 'sidebar' ||
		layout.snapped !== side ||
		state.settings?.sidePanelPending === true;
	if (!changed) return;
	await write({
		settings: {
			...(state.settings ?? {}),
			surface: 'column',
			columnPending: false,
			sidePanelPending: false,
			layout: normalizeLayout({ ...layout, mode: 'sidebar', side, snapped: side, docked: true, panelOpen: false })
		}
	});
	await refreshAllTabs();
}

/** Панель закрыли (нативный крестик) — окна нет нигде. */
async function syncSidePanelClosed() {
	const state = await read();
	// уже на странице: это мы сами закрыли колонку, возвращая окно — ничего не меняем
	if (surfaceOf(state.settings) === 'float') return;
	const layout = normalizeLayout(state.settings?.layout);
	await write({
		settings: {
			...(state.settings ?? {}),
			surface: 'float',
			columnPending: false,
			layout: normalizeLayout({ ...layout, docked: false, panelOpen: false })
		},
		panelPingAt: 0
	});
	await refreshAllTabs();
}

function clamp(value, min, max) {
	const num = Number(value);
	if (!Number.isFinite(num)) return min;
	return Math.min(max, Math.max(min, num));
}

function truncate(text, max = 120) {
	const value = String(text ?? '').replace(/\s+/g, ' ').trim();
	return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function newId(prefix) {
	return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Нормализует адрес страницы: origin + путь без хэша и хвостового слеша. */
export function normalizeUrl(url) {
	try {
		const parsed = new URL(url);
		const path = parsed.pathname.replace(/\/+$/, '');
		return `${parsed.origin}${path || '/'}`;
	} catch {
		return '';
	}
}

/** Страница привязки подходит к адресу вкладки. */
export function urlMatches(bindingUrl, pageUrl) {
	const bound = normalizeUrl(bindingUrl);
	const page = normalizeUrl(pageUrl);
	if (!bound || !page) return false;
	if (bound === page) return true;
	if (page.startsWith(`${bound}/`)) return true;
	if (bound.endsWith('/') && page.startsWith(bound)) return true;
	return false;
}

/** Есть ли в проектах привязки к страницам: если нет, окну расширения нечего ограничивать. */
export function hasBindings(state) {
	return Object.values(state?.bindings ?? {}).some((list) => (Array.isArray(list) ? list.length : 0) > 0);
}

/**
 * Показывать ли окно на этой странице.
 * — страница привязана к проекту: да;
 * — привязок нет вовсе: как раньше, на любой странице;
 * — привязки есть, а страница чужая: только если окно открыли вручную именно здесь (layout.page).
 */
export function panelVisibleOn(state, url) {
	if (resolveBinding(state, url, '')) return true;
	if (!hasBindings(state)) return true;
	const page = normalizeUrl(state?.settings?.layout?.page ?? '');
	return Boolean(page) && urlMatches(page, url);
}

function normalizeAgent(raw = {}) {
	const state = raw.state && typeof raw.state === 'object' && !Array.isArray(raw.state) ? raw.state : {};
	return {
		autoContinue: raw.autoContinue ?? DEFAULT_AGENT.autoContinue,
		minDelay: clamp(raw.minDelay ?? DEFAULT_AGENT.minDelay, 0, 3600),
		maxIterations: clamp(raw.maxIterations ?? DEFAULT_AGENT.maxIterations, 1, 10000),
		continuation: String(raw.continuation ?? DEFAULT_AGENT.continuation),
		systemPrompt: String(raw.systemPrompt ?? ''),
		state
	};
}

function normalizeProject(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const source = raw.project && typeof raw.project === 'object' ? raw.project : raw;
	return {
		id: String(source.id || newId('prj')),
		name: String(source.name ?? '').trim() || 'Новый проект',
		description: String(source.description ?? '').trim(),
		format: source.format === 'mono' ? 'mono' : 'single',
		modules: Array.isArray(source.modules) ? source.modules : [],
		createdAt: Number(source.createdAt) || Date.now(),
		updatedAt: Number(source.updatedAt) || Date.now(),
		agent: normalizeAgent(source.agent)
	};
}

/** Поля набора селекторов: пустое поле → стандартный селектор Syntx (`selectors.js`). */
function normalizeSelectors(raw) {
	const selectors = raw && typeof raw === 'object' ? raw : {};
	const out = {};
	for (const key of SELECTOR_KEYS) out[key] = String(selectors[key] ?? '');
	return withSelectorDefaults(out);
}

function normalizeBinding(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const url = normalizeUrl(raw.url);
	if (!url) return null;
	const selectors = raw.selectors && typeof raw.selectors === 'object' ? raw.selectors : {};
	return {
		id: String(raw.id || newId('bind')),
		url,
		title: String(raw.title ?? ''),
		selectors: normalizeSelectors(selectors),
		createdAt: Number(raw.createdAt) || Date.now(),
		lastSeenAt: Number(raw.lastSeenAt) || 0
	};
}

function normalizeRun(raw = {}) {
	return {
		status: ['running', 'paused'].includes(raw.status) ? raw.status : 'idle',
		bindingId: raw.bindingId ?? null,
		iteration: Number(raw.iteration) || 0,
		queue: Array.isArray(raw.queue) ? raw.queue.filter((item) => item?.task) : [],
		nextAt: Number(raw.nextAt) || 0,
		lastHash: String(raw.lastHash ?? ''),
		activeModel: String(raw.activeModel ?? ''),
		log: Array.isArray(raw.log) ? raw.log.slice(-MAX_LOG) : [],
		updatedAt: Number(raw.updatedAt) || 0
	};
}

function addLog(run, kind, text) {
	run.log = [...(run.log ?? []), { ts: Date.now(), kind, text }].slice(-MAX_LOG);
	run.updatedAt = Date.now();
}

/** Ищет проект и привязку, подходящую к адресу страницы. */
function resolveBinding(state, url, projectId = '') {
	const projects = state.projects ?? [];
	const bindings = state.bindings ?? {};
	let best = null;
	for (const project of projects) {
		if (projectId && project.id !== projectId) continue;
		for (const binding of bindings[project.id] ?? []) {
			if (!urlMatches(binding.url, url)) continue;
			if (!best || binding.url.length > best.binding.url.length) {
				best = { project, binding: { ...binding, selectors: normalizeSelectors(binding.selectors) } };
			}
		}
	}
	return best;
}

/** Отправляет текст в поле ввода привязанной страницы. */
async function sendTextToBinding(projectId, binding, text) {
	const tabs = await chrome.tabs.query({});
	const matches = tabs.filter((tab) => tab.url && urlMatches(binding.url, tab.url));
	const ordered = matches.sort((a, b) => Number(b.active) - Number(a.active));
	const lastError = ordered.length ? 'Поле ввода не найдено на странице' : 'Привязанная страница не открыта';
	for (const tab of ordered) {
		try {
			const response = await chrome.tabs.sendMessage(tab.id, { type: 'content:send', text });
			if (response?.ok) return { ok: true, tabId: tab.id };
		} catch {
			/* вкладка без content script — пробуем следующую */
		}
	}
	return { ok: false, error: lastError };
}

/** Отправляет сообщение в content script вкладки, где открыта привязанная страница. */
async function sendToBindingTab(binding, message) {
	const tabs = await chrome.tabs.query({});
	const matches = tabs.filter((tab) => tab.url && urlMatches(binding.url, tab.url));
	const ordered = matches.sort((a, b) => Number(b.active) - Number(a.active));
	for (const tab of ordered) {
		try {
			const response = await chrome.tabs.sendMessage(tab.id, message);
			return { ok: true, tabId: tab.id, response };
		} catch {
			/* вкладка без content script — пробуем следующую */
		}
	}
	return { ok: false, error: ordered.length ? 'Content script не отвечает — обновите страницу' : 'Привязанная страница не открыта' };
}

function logAndSaveRun(runs, projectId, run) {
	runs[projectId] = run;
	return write({ runs });
}

/** Планирует следующий запуск pump. */
function schedule(projectId, delayMs) {
	const wait = Math.max(0, delayMs);
	const prev = timers.get(projectId);
	if (prev) clearTimeout(prev);
	if (wait <= 60000) {
		const timer = setTimeout(() => {
			timers.delete(projectId);
			serial(() => pump(projectId)).catch(() => {});
		}, wait);
		timers.set(projectId, timer);
	}
	chrome.alarms.create(ALARM, { when: Date.now() + Math.max(30000, wait) });
}

/** Отправляет следующую задачу из очереди, если пришло время. */
async function pump(projectId) {
	const state = await read();
	const project = state.projects.find((item) => item.id === projectId);
	if (!project) return;
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	runs[projectId] = run;
	if (run.status !== 'running') return;

	const agent = normalizeAgent(project.agent);
	if (!run.queue.length) return;
	const now = Date.now();
	if (run.nextAt && run.nextAt > now) {
		schedule(projectId, run.nextAt - now);
		return;
	}
	if (run.iteration >= agent.maxIterations) {
		run.status = 'idle';
		addLog(run, 'stop', `Достигнут лимит шагов (${agent.maxIterations})`);
		await logAndSaveRun(runs, projectId, run);
		return;
	}

	const item = run.queue[0];
	const binding =
		(state.bindings[projectId] ?? []).find((entry) => entry.id === run.bindingId) ??
		(state.bindings[projectId] ?? [])[0];
	if (!binding) {
		run.status = 'paused';
		addLog(run, 'error', 'Нет привязки к странице — привяжите страницу чата');
		await logAndSaveRun(runs, projectId, run);
		return;
	}

	const modelName = String(item.assign ?? '').trim();
	if (modelName && modelName !== run.activeModel && binding.selectors?.model) {
		const switched = await sendToBindingTab(binding, { type: 'content:set-model', name: modelName });
		if (switched.ok && switched.response?.ok) addLog(run, 'cmd', `Модель: ${modelName}`);
		else addLog(run, 'info', `Модель «${modelName}» не переключена: ${switched.response?.error || switched.error || 'нет селектора'}`);
		run.activeModel = switched.ok && switched.response?.ok ? modelName : run.activeModel;
	} else if (modelName) {
		run.activeModel = modelName;
	}

	const text = composeTaskText({
		task: item.task,
		iteration: run.iteration + 1,
		state: agent.state,
		reminder: TASK_REMINDER,
		role: item.role ?? '',
		model: modelName
	});
	const result = await sendTextToBinding(projectId, binding, text);
	if (!result.ok) {
		run.status = 'paused';
		addLog(run, 'error', `Не удалось отправить задачу: ${result.error}`);
		await logAndSaveRun(runs, projectId, run);
		return;
	}
	run.queue = run.queue.slice(1);
	run.iteration += 1;
	run.bindingId = binding.id;
	run.nextAt = 0;
	addLog(run, 'send', `Шаг ${run.iteration}: ${truncate(item.task, 100)}`);
	await logAndSaveRun(runs, projectId, run);
}

/** Маршрутизация задачи: явные assign/role из команды или правило из настроек оркестратора. */
function matchRoute(settings, task, command = {}) {
	const explicit = {
		assign: String(command.assign ?? '').trim(),
		role: String(command.role ?? '').trim(),
		prompt: ''
	};
	if (explicit.assign || explicit.role) return explicit;
	const rules = Array.isArray(settings?.orchestrator?.rules) ? settings.orchestrator.rules : [];
	const text = String(task ?? '').toLowerCase();
	for (const rule of rules) {
		const match = String(rule.match ?? '').trim().toLowerCase();
		if (!match) continue;
		let hit = false;
		try {
			hit = new RegExp(match, 'i').test(text);
		} catch {
			hit = text.includes(match);
		}
		if (hit) return { assign: String(rule.modelId ?? ''), role: String(rule.role ?? ''), prompt: String(rule.prompt ?? '') };
	}
	return { assign: '', role: '', prompt: '' };
}

/** Обрабатывает ответ нейросети: разбирает команды и двигает цикл. */
async function handleAssistant(sender, message) {
	const url = message.url || sender.tab?.url || '';
	const state = await read();
	const found = resolveBinding(state, url, message.projectId ?? '');
	if (!found) return { ok: true, skipped: 'no-binding' };
	const { project } = found;
	const runs = { ...state.runs };
	const run = normalizeRun(runs[project.id]);
	runs[project.id] = run;
	const text = String(message.text ?? '');
	const hash = `${text.length}:${text.slice(-64)}:${text.slice(0, 32)}`;
	if (run.lastHash === hash) return;
	run.lastHash = hash;
	if (run.status !== 'running') {
		await logAndSaveRun(runs, project.id, run);
		return { ok: true, skipped: 'not-running' };
	}

	const agent = normalizeAgent(project.agent);
	const { commands, errors } = parseCommands(message.text);
	for (const error of errors.slice(0, 3)) addLog(run, 'error', error);

	let stopped = false;
	let queued = 0;
	let stateChanged = false;
	for (const command of commands) {
		if (command.cmd === 'next' && command.task) {
			const route = matchRoute(state.settings, command.task, command);
			run.queue = [...run.queue, { task: command.task, delaySec: clamp(command.delay ?? agent.minDelay, 0, 3600), ...route }];
			queued += 1;
			addLog(run, 'cmd', `next: ${truncate(command.task, 90)}${route.assign ? ` → ${route.assign}` : ''}`);
		} else if (command.cmd === 'queue' && Array.isArray(command.tasks)) {
			for (const task of command.tasks) {
				const route = matchRoute(state.settings, task, command);
				run.queue = [...run.queue, { task, delaySec: clamp(command.delay ?? agent.minDelay, 0, 3600), ...route }];
				queued += 1;
			}
			addLog(run, 'cmd', `queue: ${command.tasks.length} задач`);
		} else if (command.cmd === 'wait') {
			run.nextAt = Date.now() + clamp(command.sec, 0, 86400) * 1000;
			addLog(run, 'cmd', `wait: ${command.sec} с`);
		} else if (command.cmd === 'set' && command.key) {
			agent.state[command.key] = String(command.value ?? '');
			stateChanged = true;
			addLog(run, 'cmd', `set: ${command.key}=${truncate(command.value, 60)}`);
		} else if (command.cmd === 'notify') {
			addLog(run, 'cmd', `notify: ${truncate(command.text, 90)}`);
			try {
				chrome.notifications.create(newId('note'), {
					type: 'basic',
					iconUrl: 'icons/icon-128.png',
					title: `Syntx · ${project.name}`,
					message: String(command.text ?? 'Сообщение агента')
				});
			} catch {
				/* уведомления недоступны */
			}
		} else if (command.cmd === 'open' && command.url) {
			addLog(run, 'cmd', `open: ${truncate(command.url, 90)}`);
			if (sender.tab?.id) await chrome.tabs.update(sender.tab.id, { url: command.url }).catch(() => {});
		} else if (command.cmd === 'stop') {
			stopped = true;
			run.status = 'idle';
			run.queue = [];
			run.nextAt = 0;
			addLog(run, 'stop', command.reason ? `stop: ${truncate(command.reason, 100)}` : 'stop');
		} else if (command.cmd) {
			addLog(run, 'error', `Неизвестная команда: ${command.cmd}`);
		}
	}

	if (stopped) {
		await logAndSaveRun(runs, project.id, run);
		return;
	}

	if (!queued && agent.autoContinue) {
		const delaySec = agent.minDelay;
		run.queue = [...run.queue, { task: agent.continuation, delaySec }];
		addLog(run, 'auto', `Продолжение по умолчанию через ${delaySec} с`);
	}

	if (run.queue.length) {
		const first = run.queue[0];
		const delay = clamp(first.delaySec ?? agent.minDelay, 0, 3600) * 1000;
		run.nextAt = Date.now() + delay;
	}

	await logAndSaveRun(runs, project.id, run);
	if (stateChanged) {
		const projects = state.projects.map((item) =>
			item.id === project.id ? { ...item, agent: { ...normalizeAgent(item.agent), state: agent.state } } : item
		);
		await write({ projects });
	}
	if (run.status === 'running') await pump(project.id);
	return { ok: true };
}

/** Запускает цикл: ставит первую задачу и отправляет её сразу. */
async function startRun(projectId, firstTask = '') {
	const state = await read();
	const project = state.projects.find((item) => item.id === projectId);
	if (!project) return { ok: false, error: 'Проект не найден' };
	const bindings = state.bindings[projectId] ?? [];
	if (!bindings.length) return { ok: false, error: 'Сначала привяжите страницу чата' };
	const agent = normalizeAgent(project.agent);
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	runs[projectId] = run;
	const fresh = run.status === 'idle';
	run.status = 'running';
	run.bindingId = run.bindingId && bindings.some((b) => b.id === run.bindingId) ? run.bindingId : bindings[0].id;
	const task = String(firstTask ?? '').trim() || agent.continuation;
	if (fresh) {
		run.iteration = 0;
		run.queue = [];
		run.lastHash = '';
	}
	if (!run.queue.length) {
		run.queue = [{ task, delaySec: 0 }];
		addLog(run, 'cmd', `Старт: ${truncate(task, 90)}`);
	}
	run.nextAt = Date.now();
	await logAndSaveRun(runs, projectId, run);
	await pump(projectId);
	return { ok: true };
}

async function pauseRun(projectId) {
	const state = await read();
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	if (run.status === 'running') {
		run.status = 'paused';
		addLog(run, 'info', 'Пауза');
	}
	await logAndSaveRun(runs, projectId, run);
	return { ok: true };
}

async function resumeRun(projectId) {
	const state = await read();
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	run.status = 'running';
	run.nextAt = Date.now();
	addLog(run, 'info', 'Продолжение');
	await logAndSaveRun(runs, projectId, run);
	await pump(projectId);
	return { ok: true };
}

async function stopRun(projectId) {
	const state = await read();
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	run.status = 'idle';
	run.queue = [];
	run.nextAt = 0;
	addLog(run, 'stop', 'Остановлено пользователем');
	await logAndSaveRun(runs, projectId, run);
	return { ok: true };
}

/** Отправляет произвольный текст (например системный промпт) в привязанную страницу. */
async function sendManual(projectId, text) {
	const state = await read();
	const bindings = state.bindings[projectId] ?? [];
	const runs = { ...state.runs };
	const run = normalizeRun(runs[projectId]);
	const binding = bindings.find((item) => item.id === run.bindingId) ?? bindings[0];
	if (!binding) return { ok: false, error: 'Нет привязки к странице' };
	const result = await sendTextToBinding(projectId, binding, text);
	if (result.ok) {
		addLog(run, 'send', `Отправлено вручную: ${truncate(text, 80)}`);
		await logAndSaveRun(runs, projectId, run);
	}
	return result;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
	const handle = async () => {
		if (message?.type === 'content:hello') {
			const state = await read();
			const found = resolveBinding(state, message.url, '');
			const panel = panelVisibleOn(state, message.url);
			if (!found) return { binding: null, project: null, panel };
			const bindings = state.bindings[found.project.id] ?? [];
			const freshTitle = message.title || found.binding.title;
			const stale = !found.binding.lastSeenAt || Date.now() - found.binding.lastSeenAt > 60000;
			const needsWrite = stale || freshTitle !== found.binding.title;
			let current = found.binding;
			if (needsWrite) {
				const updated = bindings.map((binding) =>
					binding.id === found.binding.id ? { ...binding, title: freshTitle, lastSeenAt: Date.now() } : binding
				);
				await write({ bindings: { ...state.bindings, [found.project.id]: updated } });
				current = { ...found.binding, title: freshTitle, lastSeenAt: Date.now() };
			}
			return {
				projectId: found.project.id,
				project: { id: found.project.id, name: found.project.name },
				binding: current,
				panel
			};
		}
		if (message?.type === 'content:assistant') {
			return handleAssistant(sender, message);
		}
		if (message?.type === 'picker:result') {
			const state = await read();
			const list = state.bindings?.[message.projectId] ?? [];
			const updated = list.map((item) =>
				item.id === message.bindingId
					? { ...item, selectors: { ...normalizeSelectors(item.selectors), [message.field]: String(message.selector ?? '') }, lastSeenAt: Date.now() }
					: item
			);
			await write({ bindings: { ...state.bindings, [message.projectId]: updated } });
			return { ok: true };
		}
		if (message?.type === 'ui:action') {
			const { action, projectId } = message;
			if (action === 'run:start') return startRun(projectId, message.task);
			if (action === 'run:pause') return pauseRun(projectId);
			if (action === 'run:resume') return resumeRun(projectId);
			if (action === 'run:stop') return stopRun(projectId);
			if (action === 'task:send') return sendManual(projectId, String(message.text ?? ''));
			if (action === 'picker:start') {
				const state = await read();
				const binding = (state.bindings[projectId] ?? []).find((item) => item.id === message.bindingId);
				if (!binding) return { ok: false, error: 'Привязка не найдена' };
				const sent = await sendToBindingTab(binding, {
					type: 'content:pick',
					projectId,
					bindingId: binding.id,
					field: message.field
				});
				if (!sent.ok) return { ok: false, error: sent.error };
				return { ok: true };
			}
			if (action === 'picker:cancel') {
				const state = await read();
				const bindings = Object.values(state.bindings ?? {}).flat();
				await Promise.all(bindings.map((binding) => sendToBindingTab(binding, { type: 'content:pick-cancel' })));
				return { ok: true };
			}
			if (action === 'history:count' || action === 'history:trim') {
				const state = await read();
				const binding = (state.bindings[projectId] ?? []).find((item) => item.id === message.bindingId);
				if (!binding) return { ok: false, error: 'Привязка не найдена' };
				const sent = await sendToBindingTab(binding, {
					type: 'content:history',
					op: action === 'history:trim' ? 'trim' : 'count',
					keep: message.keep
				});
				if (!sent.ok) return { ok: false, error: sent.error };
				return { ok: Boolean(sent.response?.ok), ...sent.response };
			}
			if (action === 'prompt:apply') {
				const tab = sender.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
				if (!tab?.id) return { ok: false, error: 'Нет активной вкладки' };
				try {
					const response = await chrome.tabs.sendMessage(tab.id, {
						type: 'content:apply-prompt',
						kind: message.kind,
						scope: message.scope,
						text: message.text,
						send: message.send === true
					});
					return response ?? { ok: false, error: 'Страница не ответила' };
				} catch {
					return { ok: false, error: 'На этой вкладке нет чата Syntx' };
				}
			}
			if (action === 'panel:close') {
				const tab = sender.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
				if (tab?.id) await chrome.tabs.sendMessage(tab.id, { type: 'content:panel-close' }).catch(() => {});
				return { ok: true };
			}
			if (action === 'panel:enable') {
				// панель могла быть выключена для вкладки (это её закрывает) — включаем перед открытием
				const tab = sender.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
				try {
					if (tab?.id) await chrome.sidePanel.setOptions({ tabId: tab.id, enabled: true });
				} catch {
					/* ignore */
				}
				return { ok: true };
			}
			if (action === 'panel:open-side') {
				// окно уходит в боковую колонку браузера (chrome.sidePanel), на странице его не остаётся.
				// opened=true — колонку открыл сам фрейм окна (там был жест пользователя).
				// opened=false — жест не дошёл: окно на странице не трогаем, а режим запоминаем как
				// «колонка запрошена»: её откроет клик по иконке расширения (там жест есть всегда).
				let opened = message.opened === true;
				if (!opened) opened = (await openSidePanel(sender)).ok;
				const state = await read();
				const settings = { ...(state.settings ?? {}) };
				if (!opened) {
					await write({ settings: { ...settings, columnPending: true } });
					return { ok: true, pending: true };
				}
				const layout = normalizeLayout(settings.layout);
				const side = layout.snapped ?? layout.side;
				await write({
					settings: {
						...settings,
						surface: 'column',
						columnPending: false,
						sidePanelPending: false,
						layout: normalizeLayout({ ...layout, mode: 'sidebar', side, snapped: side, docked: true, panelOpen: false })
					},
					panelPingAt: Date.now()
				});
				await refreshAllTabs();
				return { ok: true };
			}
			if (action === 'panel:ready') {
				await syncSidePanelOpened();
				return { ok: true };
			}
			if (action === 'panel:undock') {
				// из боковой колонки браузера обратно на страницу: окно-наплыв
				const state = await read();
				const layout = normalizeLayout(state.settings?.layout);
				const side = layout.snapped ?? layout.side;
				const tab = sender.tab ?? (await chrome.tabs.query({ active: true, lastFocusedWindow: true }))[0];
				await write({
					settings: {
						...(state.settings ?? {}),
						surface: 'float',
						columnPending: false,
						sidePanelPending: false,
						layout: normalizeLayout({ ...layout, mode: 'sidebar', side, snapped: side, docked: false, panelOpen: true, page: normalizeUrl(tab?.url ?? '') })
					},
					panelPingAt: 0
				});
				await closeSidePanel(sender);
				await refreshAllTabs();
				return { ok: true };
			}
			if (action === 'panel:close-side') {
				const state = await read();
				const layout = normalizeLayout(state.settings?.layout);
				await write({
					settings: { ...(state.settings ?? {}), surface: 'float', columnPending: false, layout: { ...layout, panelOpen: false } },
					panelPingAt: 0
				});
				await closeSidePanel(sender);
				await refreshAllTabs();
				return { ok: true };
			}
			if (action === 'binding:test') {
				const state = await read();
				const binding = (state.bindings[projectId] ?? []).find((item) => item.id === message.bindingId);
				if (!binding) return { ok: false, error: 'Привязка не найдена' };
				const tabs = await chrome.tabs.query({});
				const tab = tabs.find((item) => item.url && urlMatches(binding.url, item.url));
				if (!tab) return { ok: false, error: 'Страница не открыта' };
				try {
					const response = await chrome.tabs.sendMessage(tab.id, { type: 'content:ping' });
					return { ok: Boolean(response?.ok), detail: response };
				} catch {
					return { ok: false, error: 'Content script не отвечает — обновите страницу' };
				}
			}
			return { ok: false, error: 'Неизвестное действие' };
		}
		return { ok: false };
	};
	Promise.resolve()
		.then(() => serial(handle))
		.then((result) => sendResponse(result))
		.catch((error) => sendResponse({ ok: false, error: String(error?.message ?? error) }));
	return true;
});

function pumpAll() {
	return serial(async () => {
		const state = await read();
		for (const projectId of Object.keys(state.runs ?? {})) await pump(projectId);
	}).catch(() => {});
}

chrome.alarms.onAlarm.addListener((alarm) => {
	if (alarm.name !== ALARM) return;
	pumpAll();
});

chrome.runtime.onStartup.addListener(() => {
	pumpAll();
	disableLegacySurfaces().catch(() => {});
});

chrome.runtime.onInstalled.addListener(() => {
	disableLegacySurfaces().catch(() => {});
});

// Клик по иконке расширения — единственный переключатель режима «окно в колонке / окно на странице».
// Решение принимается по снимку состояния ДО любых await: chrome.sidePanel.open() открывает
// колонку только в жесте пользователя, а любой await этот жест теряет.
async function handleIconClick(tab, snapshot) {
	const settings = snapshot?.settings ?? null;
	const surface = settings ? surfaceOf(settings) : 'float';
	const alive = panelAliveOf(snapshot);

	// 1) колонка открыта — возвращаем окно на страницу окном-наплывом
	if (surface === 'column' && alive) {
		const state = await read();
		const layout = normalizeLayout(state.settings?.layout);
		const side = layout.snapped ?? layout.side;
		await write({
			settings: {
				...(state.settings ?? {}),
				surface: 'float',
				columnPending: false,
				sidePanelPending: false,
				layout: normalizeLayout({ ...layout, mode: 'sidebar', side, snapped: side, docked: false, panelOpen: true, page: normalizeUrl(tab?.url ?? '') })
			},
			panelPingAt: 0
		});
		await closeSidePanel({ tab });
		await refreshAllTabs();
		return;
	}

	// 2) колонка запрошена, но не открыта (жест из окна на странице не дошёл) —
	// открываем её здесь, сразу, пока жест ещё наш
	if (surface === 'column' || settings?.columnPending === true) {
		const res = await openSidePanel({ tab });
		if (!res.ok) {
			// жест не дожил (фон только что проснулся) — запоминаем намерение: следующий клик откроет
			const state = await read();
			await write({ settings: { ...(state.settings ?? {}), columnPending: true } });
			return;
		}
		const state = await read();
		const layout = normalizeLayout(state.settings?.layout);
		const side = layout.snapped ?? layout.side;
		await write({
			settings: {
				...(state.settings ?? {}),
				surface: 'column',
				columnPending: false,
				sidePanelPending: false,
				layout: normalizeLayout({ ...layout, mode: 'sidebar', side, snapped: side, docked: true, panelOpen: false })
			},
			panelPingAt: Date.now()
		});
		await refreshAllTabs();
		return;
	}

	// 3) окно на странице: клик по иконке показывает/скрывает его
	const state = await read();
	const layout = normalizeLayout(state.settings?.layout);
	// окно открыто глобально, но на этой странице его не видно (проект привязан к другой) — открываем здешнее
	const allowedHere = panelVisibleOn(state, tab?.url ?? '');
	const willOpen = !layout.panelOpen || !allowedHere;
	await write({
		settings: {
			...(state.settings ?? {}),
			surface: 'float',
			columnPending: false,
			layout: normalizeLayout({
				...layout,
				docked: false,
				panelOpen: willOpen,
				page: willOpen ? normalizeUrl(tab?.url ?? '') : ''
			})
		}
	});
	if (tab?.id) await chrome.tabs.sendMessage(tab.id, { type: 'content:refresh' }).catch(() => {});
}

chrome.action.onClicked.addListener((tab) => {
	const snapshot = cachedState;
	if (snapshot) {
		handleIconClick(tab, snapshot).catch(() => {});
		return;
	}
	// фон только проснулся и снимка ещё нет — читаем storage; если жест не доживёт,
	// handleIconClick сам запомнит «колонка запрошена» и следующий клик её откроет
	serial(async () => {
		const state = await read();
		cachedState = state;
		await handleIconClick(tab, state);
	}).catch(() => {});
});

import { buildCommandsBlock } from './buildCommands.js';

/**
 * Компилятор промптов Syntx AI Toolkit.
 * Чистые функции: конфиги приходят снаружи (объекты), внутри — только строки.
 */

/** Лимит системного промпта, символов. */
export const SYSTEM_LIMIT = 4000;

/** Порог жёлтой зоны счётчика. */
export const SYSTEM_WARN = 3400;

/** Сценарии стартового промпта. */
export const SCENARIOS = [
	{ id: 'deploy', title: 'Развёртывание с нуля', directive: 'Разверни проект с нуля: структура, конфиги, сборка, деплой.' },
	{ id: 'feature', title: 'Новая фича', directive: 'Добавь новую функциональность, не ломая существующее поведение.' },
	{ id: 'bugfix', title: 'Багфикс', directive: 'Найди корневую причину и исправь баг минимальным изменением.' },
	{ id: 'handoff', title: 'Передача эстафеты', directive: 'Прими эстафету: прочитай .ai/STATE.md и продолжи со следующего шага.' }
];

/** Длина текста в символах. */
export function charCount(text) {
	return String(text ?? '').length;
}

/** Зона счётчика: ok < 3400, warn 3400–4000, over > 4000. */
export function limitStatus(count, limit = SYSTEM_LIMIT) {
	if (count > limit) return 'over';
	if (count >= SYSTEM_WARN) return 'warn';
	return 'ok';
}

/** Подсказка, что сжать, если лимит превышен. */
export function shrinkHint(count, limit = SYSTEM_LIMIT) {
	if (count <= limit) return '';
	return `Перебор на ${count - limit} симв.: сократи описание задачи, отключи лишние навыки или пакеты правил.`;
}

/** Навыки — строками «- **Name** — shortDesc (когда: trigger)». */
export function skillLines(skills) {
	return (skills ?? [])
		.filter(Boolean)
		.map((skill) => `- **${skill.name}** — ${skill.shortDesc} (когда: ${skill.trigger})`)
		.join('\n');
}

/** Пакеты правил — markdown-блоками. */
export function rulesLines(packages) {
	return (packages ?? [])
		.filter(Boolean)
		.map((pack) => `### ${pack.title}\n${(pack.rules ?? []).map((rule) => `- ${rule}`).join('\n')}`)
		.join('\n\n');
}

/** Строка модуля: «path — тип: стек». */
export function moduleLine(module, archetype) {
	const path = module.path || '.';
	const stack = (module.stack ?? []).join(' · ') || 'стек не выбран';
	const type = archetype?.title ?? module.archetypeId ?? 'свой тип';
	return `- \`${path}\` — ${type}: ${stack}`;
}

/** Блок «Проект» для всех промптов. */
export function projectBlock(project, archetypes = []) {
	const lines = [];
	lines.push(`- Название: ${project.name || 'Без названия'}`);
	if (project.format === 'mono') {
		lines.push(`- Формат: монорепозиторий \`${project.rootName || 'root'}\``);
	} else {
		lines.push('- Формат: одиночный проект');
	}
	const modules = project.modules ?? [];
	if (modules.length) {
		lines.push('- Модули:');
		for (const module of modules) {
			const archetype = archetypes.find((item) => item.id === module.archetypeId);
			lines.push(`  ${moduleLine(module, archetype)}`);
		}
	}
	return lines.join('\n');
}

/** Блок «Точки входа». */
export function entriesBlock(project, archetypes = []) {
	const lines = [];
	const entry = String(project.prompts?.entry ?? '').trim();
	if (entry) lines.push(`- Точка входа: \`${entry}\``);
	for (const module of project.modules ?? []) {
		const archetype = (archetypes ?? []).find((item) => item.id === module.archetypeId);
		const base = module.path ? `${module.path}/` : '';
		const dir = module.customEntry || archetype?.entry || 'src';
		lines.push(`- ${archetype?.title ?? module.archetypeId ?? 'модуль'}: \`${base}${dir}\``);
	}
	if (!lines.length) return '';
	return ['## Точки входа', '', ...lines].join('\n');
}

/** Блок «Вторая память». */
export function memoryBlock(project) {
	if (!project.memory) return '';
	return [
		'## Вторая память (.ai/)',
		'',
		'- В начале сессии прочитай `.ai/STATE.md` и `.ai/MAP.md` — там состояние и карта модулей.',
		'- После изменений обнови `.ai/STATE.md` (до 25 строк) и выполни `npm run ai:sync`.',
		'- Не читай `node_modules/`, `.svelte-kit/`, `build/`, `.git/` и исходники соседних модулей — только `*.schema.json`.'
	].join('\n');
}

/** Блок «GitHub». */
export function githubBlock(project) {
	const github = project.github ?? {};
	if (!github.enabled) return '';
	const tokenPath = github.tokenPath || '/tmp/.gh_token';
	return [
		'## GitHub и токен',
		'',
		`- Репозиторий: ${github.repoUrl || 'не указан'}, ветка: ${github.branch || 'main'}.`,
		`- Токен лежит в \`${tokenPath}\` (chmod 600). Никогда не коммить его и не печатай в чат.`,
		`- Клонирование: \`git clone ${github.repoUrl || '<repo>'}.git\`, пуш — из ветки \`${github.branch || 'main'}\`.`
	].join('\n');
}

/** Блок «Запреты». */
export function bansBlock(project) {
	const bans = [
		'- Не сканируй `node_modules/`, `.svelte-kit/`, `build/` и `.git/`.',
		'- Не выводи токены и секреты в чат и не коммить `.env`.'
	];
	if (project.memory) bans.push('- Не правь `.ai/MAP.md` руками — его генерирует `npm run ai:sync`.');
	return ['## Запреты', '', ...bans].join('\n');
}

/** Стартовый промпт: сценарий, задача, точка входа, правила, навыки. */
export function buildStartPrompt({ project, scenario, task, entry, skills, rules, archetypes }) {
	const scenarioItem = SCENARIOS.find((item) => item.id === scenario) ?? SCENARIOS[0];
	const parts = [];
	parts.push(`# Стартовый промпт — ${project.name || 'проект'}`);
	parts.push(`## Сценарий\n\n**${scenarioItem.title}.** ${scenarioItem.directive}`);
	parts.push(`## Проект\n\n${projectBlock(project, archetypes)}`);
	parts.push(`## Задача\n\n${String(task ?? '').trim() || 'Опиши задачу одним абзацем.'}`);
	if (String(entry ?? '').trim()) parts.push(`## Точка входа\n\n\`${entry.trim()}\``);
	if (rules?.length) parts.push(`## Правила\n\n${rulesLines(rules)}`);
	if (skills?.length) parts.push(`## Навыки\n\n${skillLines(skills)}`);
	parts.push(buildCommandsBlock());
	if (project.memory) {
		parts.push('## Старт работы\n\n1. Прочитай `.ai/STATE.md` и `.ai/MAP.md`.\n2. Сверься с `.ai/MAP.md`, открой только нужные модули.\n3. Сделай шаг, проверь сборкой, обнови `.ai/STATE.md`.');
	}
	return parts.join('\n\n');
}

/** Системный (общий) промпт: стек, слои, .ai/, GitHub, запреты. */
export function buildSystemCommon({ project, skills, rules, archetypes }) {
	const parts = [];
	parts.push(`# Системный промпт (общий) — ${project.name || 'проект'}`);
	parts.push(`## Проект\n\n${projectBlock(project, archetypes)}`);
	const entries = entriesBlock(project, archetypes);
	if (entries) parts.push(entries);
	parts.push('## Роль\n\nТы — инженер проекта. Работаешь в репозитории из песочницы, отвечаешь кратко и по делу.');
	if (project.atomicArch && rules?.length) parts.push(`## Архитектура\n\n${rulesLines(rules)}`);
	if (skills?.length) parts.push(`## Навыки\n\n${skillLines(skills)}`);
	const memory = memoryBlock(project);
	if (memory) parts.push(memory);
	const github = githubBlock(project);
	if (github) parts.push(github);
	parts.push(bansBlock(project));
	parts.push('## Завершение задачи\n\n- Проверь `git status`, обнови `.ai/STATE.md`, сделай коммит и пуш.\n- Отчёт: что сделано, изменённые файлы, хеш коммита, следующий шаг.');
	parts.push(buildCommandsBlock());
	return parts.join('\n\n');
}

/** Системный промпт для конкретной модели и роли. */
export function buildSystemModel({ project, model, role, skills, rules, archetypes }) {
	const parts = [];
	parts.push(`# Системный промпт (для модели) — ${model?.name ?? 'модель'}`);
	if (role) parts.push(`## Роль\n\n**${role.title}.** ${role.directive}`);
	if (model) {
		const t = model.toggles ?? {};
		const onOff = (value) => (value ? 'вкл' : 'выкл');
		parts.push(
			[
				'## Тумблеры Syntx AI',
				'',
				`- Размышления: ${onOff(t.thinking)}`,
				`- Планирование: ${onOff(t.planning)}`,
				`- Deep Research: ${onOff(t.deep_research)}`
			].join('\n')
		);
	}
	parts.push(`## Проект\n\n${projectBlock(project, archetypes)}`);
	const entriesModel = entriesBlock(project, archetypes);
	if (entriesModel) parts.push(entriesModel);
	if (skills?.length) parts.push(`## Навыки\n\n${skillLines(skills)}`);
	if (project.atomicArch && rules?.length) parts.push(`## Правила\n\n${rulesLines(rules)}`);
	const memoryModel = memoryBlock(project);
	if (memoryModel) parts.push(memoryModel);
	parts.push(bansBlock(project));
	return parts.join('\n\n');
}

/** Сниппет восстановления доступа к репо в новой песочнице (Re-auth). */
export function buildReauthSnippet({ repoUrl, branch, pat, tokenPath, statePath }) {
	const store = tokenPath || '~/.syntx/auth.env';
	const token = pat || '<PAT>';
	const url = repoUrl || '<URL репозитория>';
	const ref = branch || 'main';
	const lines = [
		`# 1) Репозиторий: ${url} (ветка ${ref})`,
		`# 2) PAT: ${token}`,
		`# 3) Куда сохранить (вне репозитория, не коммитить и не пушить):`,
		`mkdir -p "$(dirname ${store})" && cat > ${store} <<'AUTH'`,
		`GITHUB_REPO=${url}`,
		`GITHUB_BRANCH=${ref}`,
		`GITHUB_TOKEN=${token}`,
		`AUTH`,
		`chmod 600 ${store}`,
		`# Проверь, что ${store} и .env в .gitignore. Дальше бери данные из ${store}.`
	];
	if (statePath) lines.push(`# Продолжение: прочитай ${statePath} и иди с «Следующий шаг».`);
	return lines.join('\n');
}

/** Все три промпта разом (для превью и подсчёта). */
export function buildPrompts(input) {
	const { project, model, role, archetypes = [], startSkills = [], modelSkills = [], startRules = [], rules = [] } = input;
	const start = buildStartPrompt({
		project,
		scenario: input.scenario,
		task: input.task,
		entry: input.entry,
		skills: startSkills,
		rules: startRules,
		archetypes
	});
	const common = buildSystemCommon({ project, skills: [], rules, archetypes });
	const modelPrompt = buildSystemModel({ project, model, role, skills: modelSkills, rules, archetypes });
	return {
		start,
		common,
		model: modelPrompt,
		lengths: { start: charCount(start), common: charCount(common), model: charCount(modelPrompt) }
	};
}

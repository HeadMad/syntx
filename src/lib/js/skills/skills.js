/** Каталог навыков (skills): выжимки для промптов, категории и раздел «## Навыки». */

export const SKILL_CATEGORIES = [
	{ id: 'process', title: 'Процесс и качество' },
	{ id: 'design', title: 'Дизайн и UI' },
	{ id: 'frontend', title: 'Фронтенд' },
	{ id: 'docs', title: 'Документы' },
	{ id: 'custom', title: 'Мои навыки' }
];

export const SKILLS = [
	{ id: 'ponytail', name: 'Ponytail', category: 'process', popular: true, summary: 'YAGNI-лестница: минимальный рабочий код, stdlib вместо зависимостей, без лишних абстракций.' },
	{ id: 'brainstorming', name: 'Superpowers: Brainstorming', category: 'process', summary: 'Сначала вопросы и дизайн-решение, потом код.' },
	{ id: 'writing-plans', name: 'Superpowers: Writing Plans', category: 'process', summary: 'План работ: задачи по 2–5 минут, точные файлы и шаги проверки.' },
	{ id: 'systematic-debugging', name: 'Superpowers: Systematic Debugging', category: 'process', summary: '4 фазы поиска корневой причины бага вместо угадывания.' },
	{ id: 'test-driven-development', name: 'Superpowers: TDD', category: 'process', summary: 'Цикл RED → GREEN → REFACTOR: тест раньше кода.' },
	{ id: 'verification-before-completion', name: 'Superpowers: Verification', category: 'process', summary: 'Проверка перед сдачей: запустить, увидеть результат, потом отчитаться.' },
	{ id: 'find-skills', name: 'find-skills', category: 'process', summary: 'Находит и подключает подходящие навыки из skills.sh.' },
	{ id: 'skill-creator', name: 'skill-creator', category: 'process', summary: 'Помогает написать собственный SKILL.md.' },
	{ id: 'webapp-testing', name: 'webapp-testing', category: 'process', summary: 'E2E-проверка веб-приложений через Playwright.' },
	{ id: 'frontend-design', name: 'frontend-design', category: 'design', popular: true, summary: 'Осознанный визуальный стиль: типографика, палитра, движение — без шаблонного «ИИ-дизайна».' },
	{ id: 'ui-ux-pro-max', name: 'ui-ux-pro-max', category: 'design', popular: true, summary: 'База дизайн-решений: 50+ стилей, палитры, пары шрифтов, UX-правила, 10 стеков.' },
	{ id: 'web-design-guidelines', name: 'web-design-guidelines', category: 'design', popular: true, summary: 'Аудит UI по Web Interface Guidelines: доступность, фокус, формы, анимации.' },
	{ id: 'shadcn-ui', name: 'shadcn/ui', category: 'design', summary: 'Компоненты shadcn/ui на Radix + Tailwind: доступность и единый стиль.' },
	{ id: 'tailwind-design-system', name: 'tailwind-design-system', category: 'design', summary: 'Дизайн-система на Tailwind: токены, шкалы, варианты компонентов.' },
	{ id: 'sleek-design-mobile-apps', name: 'sleek-design-mobile-apps', category: 'design', summary: 'Mobile-first дизайн под iOS и Android.' },
	{ id: 'theme-factory', name: 'theme-factory', category: 'design', summary: 'Готовые темы оформления: цвета и шрифты.' },
	{ id: 'canvas-design', name: 'canvas-design', category: 'design', summary: 'Постеры, обложки и композиции в PNG/PDF.' },
	{ id: 'brand-guidelines', name: 'brand-guidelines', category: 'design', summary: 'Фирменный стиль Anthropic: цвета и типографика.' },
	{ id: 'artifacts-builder', name: 'artifacts-builder', category: 'design', summary: 'Интерактивные HTML-артефакты на React + Tailwind + shadcn.' },
	{ id: 'algorithmic-art', name: 'algorithmic-art', category: 'design', summary: 'Генеративное искусство на p5.js.' },
	{ id: 'vercel-react-best-practices', name: 'vercel-react-best-practices', category: 'frontend', summary: 'Практики React/Next.js: производительность, RSC, кэширование.' },
	{ id: 'vercel-composition-patterns', name: 'vercel-composition-patterns', category: 'frontend', summary: 'Композиция компонентов: compound-паттерны и гибкие API.' },
	{ id: 'docx', name: 'docx', category: 'docs', summary: 'Word-документы с оформлением, таблицами и оглавлением.' },
	{ id: 'pdf', name: 'pdf', category: 'docs', summary: 'Работа с PDF: текст, таблицы, слияние, формы.' },
	{ id: 'pptx', name: 'pptx', category: 'docs', summary: 'Презентации PowerPoint: слайды, макеты, заметки.' },
	{ id: 'xlsx', name: 'xlsx', category: 'docs', summary: 'Таблицы Excel: формулы, сводные, диаграммы.' }
];

/** Строка выжимки навыка: «- **Name** — summary». */
export function skillLine(skill) {
	return `- **${skill.name}** — ${skill.summary}`;
}

/** Список выжимок: по строке на навык. */
export function skillsBlock(skills) {
	return (skills ?? []).map(skillLine).join('\n');
}

/** Раздел «## Навыки» для системного промпта (с ведущими пустыми строками). */
export function skillsSection(skills) {
	if (!skills?.length) return '';
	return `\n\n## Навыки\n\n${skillsBlock(skills)}`;
}

/** Новый id пользовательского навыка. */
export function newSkillId() {
	if (typeof crypto !== 'undefined' && crypto.randomUUID) return `custom-${crypto.randomUUID()}`;
	return `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Нормализует свой навык: нужны название и выжимка. */
export function normalizeCustomSkill(raw) {
	if (!raw || typeof raw !== 'object') return null;
	const name = String(raw.name ?? '').trim();
	const summary = String(raw.summary ?? '').trim();
	if (!name || !summary) return null;
	return { id: typeof raw.id === 'string' && raw.id ? raw.id : newSkillId(), name, summary, custom: true };
}

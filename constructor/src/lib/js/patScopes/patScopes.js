/** Права fine-grained PAT, необходимые агенту, в зависимости от выбранных опций формы. */

export function patScopes(values) {
	const scopes = [
		{
			name: 'Contents',
			level: 'Read and write',
			why: 'коммиты и пуш кода в репозиторий',
			required: true
		},
		{
			name: 'Metadata',
			level: 'Read',
			why: 'обязательное минимальное право для любого fine-grained PAT',
			required: true
		}
	];

	const deploy = String(values.DEPLOY ?? '');
	const access = String(values.GITHUB_ACCESS ?? '');

	if (deploy.startsWith('GitHub Pages')) {
		scopes.push({
			name: 'Pages',
			level: 'Read and write',
			why: 'включить и обновлять сайт на GitHub Pages',
			required: true
		});
		scopes.push({
			name: 'Workflows',
			level: 'Read and write',
			why: 'править .github/workflows/*.yml для деплоя',
			required: true
		});
	}

	if (access.startsWith('PAT в Secrets')) {
		scopes.push({
			name: 'Secrets',
			level: 'Read and write',
			why: 'записать токен в секреты репозитория для GitHub Actions',
			required: true
		});
	}

	if (String(values.VISIBILITY ?? '').startsWith('Приватный')) {
		scopes.push({
			name: 'Administration',
			level: 'Read',
			why: 'прочитать настройки приватного репозитория (ветки, видимость)',
			required: false
		});
	}

	return scopes;
}

/** Многострочный список прав для секции промпта: «- Contents: Read and write — зачем». */
export function patSummary(values) {
	return patScopes(values)
		.map((s) => `- ${s.name}: ${s.level} — ${s.why}${s.required ? '' : ' (опционально)'}`)
		.join('\n');
}

/** Компактная строка прав для блока переменных: «Contents: Read and write; …». */
export function patShort(values) {
	return patScopes(values)
		.map((s) => `${s.name}: ${s.level}`)
		.join('; ');
}

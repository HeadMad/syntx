/** Условия видимости полей: visibleIf с equals / startsWith / includes. */

/** Проверяет, видно ли поле при текущих значениях (по условию visibleIf). */
export function isFieldVisible(field, values) {
	const cond = field.visibleIf;
	if (!cond) return true;
	const current = String(values[cond.key] ?? '');
	if (cond.equals !== undefined) return current === cond.equals;
	if (cond.startsWith !== undefined) return current.startsWith(cond.startsWith);
	if (cond.includes !== undefined) return current.includes(cond.includes);
	return true;
}

/** Отфильтровывает поля, скрытые условиями visibleIf. */
export function visibleOf(list, values) {
	return list.filter((field) => isFieldVisible(field, values));
}

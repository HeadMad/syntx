import { newId } from '$lib/js/idGen/index.js';
import { readJson, writeJson } from '$lib/js/storage/index.js';

const KEY = 'syntx-toolkit.custom.v1';

/** Стор пользовательских конфигов: свои роли, навыки и технологии (localStorage). */
class CustomConfigsStore {
	roles = $state([]);
	skills = $state([]);
	ready = $state(false);

	/** Загружает пользовательские конфиги из localStorage. */
	init() {
		if (this.ready) return;
		const saved = readJson(KEY, null);
		if (Array.isArray(saved?.roles)) this.roles = saved.roles.filter((role) => role?.id && role?.title);
		if (Array.isArray(saved?.skills)) this.skills = saved.skills.filter((skill) => skill?.id && skill?.name);
		this.ready = true;
	}

	/** Добавляет свою роль: { title, directive }. */
	addRole({ title, directive }) {
		const cleanTitle = String(title ?? '').trim();
		const cleanDirective = String(directive ?? '').trim();
		if (!cleanTitle || !cleanDirective) return null;
		const role = { id: newId('role'), title: cleanTitle, directive: cleanDirective, custom: true };
		this.roles = [...this.roles, role];
		this.#save();
		return role;
	}

	/** Удаляет свою роль. */
	removeRole(id) {
		this.roles = this.roles.filter((role) => role.id !== id);
		this.#save();
	}

	/** Добавляет свой навык: { name, shortDesc, trigger }. */
	addSkill({ name, shortDesc, trigger }) {
		const cleanName = String(name ?? '').trim();
		const cleanDesc = String(shortDesc ?? '').trim();
		if (!cleanName || !cleanDesc) return null;
		const skill = {
			id: newId('skill'),
			name: cleanName,
			shortDesc: cleanDesc,
			trigger: String(trigger ?? '').trim() || 'по необходимости',
			custom: true
		};
		this.skills = [...this.skills, skill];
		this.#save();
		return skill;
	}

	/** Удаляет свой навык. */
	removeSkill(id) {
		this.skills = this.skills.filter((skill) => skill.id !== id);
		this.#save();
	}

	#save() {
		writeJson(KEY, { roles: $state.snapshot(this.roles), skills: $state.snapshot(this.skills) });
	}
}

export const customConfigsStore = new CustomConfigsStore();
export default customConfigsStore;

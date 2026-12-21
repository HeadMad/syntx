<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiField from '$lib/svelte/ui/UiField/index.js';
	import UiSelect from '$lib/svelte/ui/UiSelect/index.js';
	import UiTextarea from '$lib/svelte/ui/UiTextarea/index.js';

	let { values = {}, presetNames = [], limit = 4000, maxText = 4000, total = 0, onpreset = null } = $props();

	const counter = $derived(`${total} / ${limit} симв. · осталось ${limit - total} · на текст — до ${maxText}`);
</script>

<UiCard title="Системный промпт">
	<UiField
		id="prompt-preset"
		label="Базовый промпт"
		hint="Краткое руководство: куда входить и что смотреть. Подставится в текст — потом правь под себя."
	>
		<UiSelect
			id="prompt-preset"
			options={presetNames}
			value={values.PRESET}
			onchange={(name) => onpreset?.(name)}
		/>
	</UiField>

	<UiField id="prompt-text" label="Текст промпта" hint={counter}>
		<UiTextarea
			id="prompt-text"
			rows={14}
			maxlength={maxText}
			placeholder="Роль, правила, что смотреть…"
			bind:value={values.TEXT}
		/>
	</UiField>
</UiCard>

<style>
	:global(.field) {
		margin-bottom: var(--sp-3);
	}
</style>

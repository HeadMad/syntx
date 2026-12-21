<script>
	import UiCard from '$lib/svelte/ui/UiCard/index.js';
	import UiField from '$lib/svelte/ui/UiField/index.js';
	import UiInput from '$lib/svelte/ui/UiInput/index.js';
	import UiSelect from '$lib/svelte/ui/UiSelect/index.js';
	import UiTextarea from '$lib/svelte/ui/UiTextarea/index.js';

	let { groups = [], selects = [], texts = [], values = {} } = $props();

	const sections = $derived(
		groups
			.map((group) => ({
				id: group.id,
				title: group.title,
				selects: selects.filter((field) => (field.group ?? 'variables') === group.id),
				texts: texts.filter((field) => field.group === group.id)
			}))
			.filter((section) => section.selects.length || section.texts.length)
	);
</script>

{#each sections as section (section.id)}
	<UiCard title={section.title}>
		{#if section.selects.length}
			<div class="grid">
				{#each section.selects as field (field.key)}
					<UiField id={field.key} label={field.label} hint={field.hint ?? ''}>
						<UiSelect id={field.key} options={field.options} bind:value={values[field.key]} />
					</UiField>
				{/each}
			</div>
		{/if}
		{#each section.texts as field (field.key)}
			<UiField id={field.key} label={field.label}>
				{#if field.multiline}
					<UiTextarea
						id={field.key}
						rows={field.rows ?? 3}
						placeholder={field.placeholder ?? ''}
						bind:value={values[field.key]}
					/>
				{:else}
					<UiInput
						id={field.key}
						placeholder={field.placeholder ?? ''}
						bind:value={values[field.key]}
					/>
				{/if}
			</UiField>
		{/each}
	</UiCard>
{/each}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--sp-3);
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>

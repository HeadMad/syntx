<script>
	let { id = '', value = $bindable(''), options = [], onchange = null } = $props();

	const items = $derived(
		options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option))
	);

	function handle(event) {
		value = event.currentTarget.value;
		onchange?.(value);
	}
</script>

<select {id} {value} onchange={handle}>
	{#each items as item (item.value)}
		<option value={item.value}>{item.label}</option>
	{/each}
</select>

<style>
	select {
		width: 100%;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		outline: none;
		transition: border-color var(--dur-fast);
	}

	select:focus {
		border-color: var(--c-accent);
	}
</style>

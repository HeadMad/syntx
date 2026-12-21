<script>
	let { id = '', value = $bindable(''), options = [] } = $props();
</script>

<select {id} bind:value>
	{#each options as option (option)}
		<option value={option}>{option}</option>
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

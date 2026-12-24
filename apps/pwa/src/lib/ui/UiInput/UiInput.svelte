<script>
	let { id = '', value = $bindable(''), placeholder = '', type = 'text', oninput = null, onchange = null } = $props();
</script>

<input {id} {type} {placeholder} bind:value {oninput} {onchange} />

<style>
	input {
		width: 100%;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		outline: none;
		transition: border-color var(--dur-fast);
	}

	input:focus {
		border-color: var(--c-accent);
	}
</style>

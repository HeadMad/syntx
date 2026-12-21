<script>
	let { id = '', value = $bindable(''), placeholder = '' } = $props();
</script>

<input {id} type="text" {placeholder} bind:value />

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

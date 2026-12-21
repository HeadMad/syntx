<script>
	let { id = '', value = $bindable(''), rows = 3, placeholder = '' } = $props();
</script>

<textarea {id} {rows} {placeholder} bind:value></textarea>

<style>
	textarea {
		width: 100%;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		outline: none;
		resize: vertical;
		min-height: 72px;
		transition: border-color var(--dur-fast);
	}

	textarea:focus {
		border-color: var(--c-accent);
	}
</style>

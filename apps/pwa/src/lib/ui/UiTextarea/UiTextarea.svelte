<script>
	let { id = '', value = $bindable(''), rows = 4, placeholder = '', maxlength = null, oninput = null } = $props();
</script>

<textarea {id} {rows} {placeholder} maxlength={maxlength ?? undefined} bind:value {oninput}></textarea>

<style>
	textarea {
		width: 100%;
		background: var(--c-surface-2);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		padding: var(--sp-2) var(--sp-3);
		outline: none;
		resize: vertical;
		min-height: 80px;
		transition: border-color var(--dur-fast);
	}

	textarea:focus {
		border-color: var(--c-accent);
	}
</style>

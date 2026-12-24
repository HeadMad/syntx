<script>
	let { name = 'info', size = 20, class: className = '' } = $props();
</script>

<span class="material-symbols-outlined {className}" style="font-size: {size}px;">{name}</span>

<style>
	span {
		user-select: none;
		flex: none;
	}
</style>

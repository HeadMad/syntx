<script>
	import { onMount } from 'svelte';
	let { open = $bindable(false), align = 'right', children } = $props();

	let rootRef = null;

	function handleOutside(event) {
		if (rootRef && !rootRef.contains(event.target)) {
			open = false;
		}
	}

	onMount(() => {
		document.addEventListener('click', handleOutside, true);
		return () => document.removeEventListener('click', handleOutside, true);
	});
</script>

<div class="popover-wrap" bind:this={rootRef}>
	{@render children()}
</div>

<style>
	.popover-wrap {
		position: relative;
		display: inline-block;
	}
</style>

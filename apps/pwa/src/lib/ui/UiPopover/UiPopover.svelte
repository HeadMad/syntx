<script>
	import { onMount } from 'svelte';
	let { open = $bindable(false), align = 'right', children } = $props();

	let rootRef = $state(null);
	let wasOpen = $state(false);

	function closeOnOutside(event) {
		if (rootRef && !rootRef.contains(event.target)) open = false;
	}

	function closeOnKey(event) {
		if (event.key === 'Escape') open = false;
	}

	function closeOnBlur(event) {
		if (open && rootRef && !rootRef.contains(event.relatedTarget)) open = false;
	}

	function closeAll() {
		open = false;
	}

	onMount(() => {
		document.addEventListener('pointerdown', closeOnOutside, true);
		document.addEventListener('keydown', closeOnKey);
		window.addEventListener('blur', closeAll);
		return () => {
			document.removeEventListener('pointerdown', closeOnOutside, true);
			document.removeEventListener('keydown', closeOnKey);
			window.removeEventListener('blur', closeAll);
		};
	});

	$effect(() => {
		if (open && !wasOpen) {
			// на случай открытия через клавиатуру — фокус остаётся на триггере, внутри контейнера
		}
		wasOpen = open;
	});
</script>

<div class="popover-wrap {align}" bind:this={rootRef} onfocusout={closeOnBlur}>
	{@render children()}
</div>

<style>
	.popover-wrap {
		position: relative;
		display: inline-block;
	}
</style>

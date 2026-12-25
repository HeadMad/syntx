<script>
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';

	let { items = [], icon = 'more_vert', title = 'Действия', variant = 'icon-plain' } = $props();

	let anchor = $state({ top: 0, bottom: 0, left: 0, right: 0 });
	let pop = $state(null);
	let open = $state(false);
	let lastClose = 0;

	function position() {
		if (!pop) return;
		const p = pop.getBoundingClientRect();
		const pad = 8;
		let left = anchor.right - p.width;
		if (left < pad) left = pad;
		if (left + p.width > window.innerWidth - pad) left = window.innerWidth - pad - p.width;
		let top = anchor.bottom + 4;
		if (top + p.height > window.innerHeight - pad) top = Math.max(pad, anchor.top - p.height - 4);
		pop.style.left = `${left}px`;
		pop.style.top = `${top}px`;
	}

	function toggle(event) {
		event?.stopPropagation();
		if (!pop) return;
		if (pop.matches(':popover-open')) {
			pop.hidePopover();
			return;
		}
		if (Date.now() - lastClose <= 250) return;
		const el = event?.currentTarget;
		if (el?.getBoundingClientRect) {
			const r = el.getBoundingClientRect();
			anchor = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
		} else {
			const r = pop.parentElement?.getBoundingClientRect();
			if (r) anchor = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
		}
		pop.showPopover();
	}

	function onToggle(event) {
		open = event.newState === 'open';
		if (open) requestAnimationFrame(position);
		else lastClose = Date.now();
	}

	function pick(item) {
		pop?.hidePopover();
		item.onclick?.();
	}
</script>

<span class="menu-root">
	<UiButton {variant} {title} onclick={toggle}>
		<UiIcon name={icon} size={20} />
	</UiButton>
	<div
		bind:this={pop}
		class="menu-pop"
		popover="auto"
		ontoggle={onToggle}
		onclick={(event) => event.stopPropagation()}
	>
		{#each items as item (item.id)}
			<button type="button" class="pop-item {item.danger ? 'danger' : ''}" onclick={() => pick(item)}>
				{#if item.icon}<UiIcon name={item.icon} size={16} />{/if}
				<span>{item.label}</span>
			</button>
		{/each}
	</div>
</span>

<style>
	.menu-root {
		display: inline-flex;
	}

	.menu-pop {
		position: fixed;
		inset: auto;
		margin: 0;
		padding: 4px;
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		box-shadow: var(--shadow-lg);
		display: flex;
		flex-direction: column;
		min-width: 200px;
		max-width: calc(100vw - 16px);
		overflow: visible;
	}

	.menu-pop:not(:popover-open) {
		display: none;
	}

	.pop-item {
		display: flex;
		align-items: center;
		gap: var(--sp-2);
		border: none;
		background: transparent;
		padding: var(--sp-2) var(--sp-3);
		text-align: left;
		font-size: var(--fs-sm);
		border-radius: var(--r-sm);
		cursor: pointer;
		color: var(--c-text);
		width: 100%;
	}

	.pop-item:hover {
		background: var(--c-surface-2);
		color: var(--c-accent);
	}

	.pop-item.danger {
		color: var(--c-over-text);
	}

	.pop-item.danger:hover {
		background: var(--c-warn-bg);
	}
</style>

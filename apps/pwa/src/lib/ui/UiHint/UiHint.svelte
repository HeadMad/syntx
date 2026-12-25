<script>
	import UiIcon from '$lib/ui/UiIcon/index.js';

	let { text = '', size = 16, label = 'Подсказка' } = $props();

	let btn = $state(null);
	let pop = $state(null);
	let open = $state(false);
	let lastClose = 0;

	function position() {
		if (!btn || !pop) return;
		const r = btn.getBoundingClientRect();
		const p = pop.getBoundingClientRect();
		const pad = 8;
		let left = r.left;
		if (left + p.width > window.innerWidth - pad) left = window.innerWidth - pad - p.width;
		if (left < pad) left = pad;
		let top = r.bottom + 6;
		if (top + p.height > window.innerHeight - pad) top = Math.max(pad, r.top - p.height - 6);
		pop.style.left = `${left}px`;
		pop.style.top = `${top}px`;
	}

	function toggle(event) {
		event?.stopPropagation();
		if (!pop) return;
		if (pop.matches(':popover-open')) pop.hidePopover();
		else if (Date.now() - lastClose > 250) pop.showPopover();
	}

	function onToggle(event) {
		open = event.newState === 'open';
		if (open) requestAnimationFrame(position);
		else lastClose = Date.now();
	}
</script>

<span class="hint-root">
	<button
		bind:this={btn}
		type="button"
		class="hint-btn"
		aria-label={label}
		aria-expanded={open}
		onclick={toggle}
	>
		<UiIcon name="help" {size} />
	</button>
	<div
		bind:this={pop}
		class="hint-pop"
		popover="auto"
		role="tooltip"
		ontoggle={onToggle}
	>
		{text}
	</div>
</span>

<style>
	.hint-root {
		display: inline-flex;
		align-items: center;
		vertical-align: middle;
		flex: none;
	}

	.hint-btn {
		border: none;
		background: transparent;
		color: var(--c-muted);
		cursor: pointer;
		padding: 2px;
		border-radius: var(--r-sm);
		display: inline-grid;
		place-items: center;
		line-height: 0;
	}

	.hint-btn:hover,
	.hint-btn[aria-expanded='true'] {
		color: var(--c-accent);
	}

	.hint-pop {
		position: fixed;
		inset: auto;
		margin: 0;
		width: max-content;
		min-width: 200px;
		max-width: min(320px, calc(100vw - 16px));
		padding: var(--sp-3);
		background: var(--c-surface);
		color: var(--c-text);
		border: 1px solid var(--c-border);
		border-radius: var(--r-sm);
		box-shadow: var(--shadow-lg);
		font-size: var(--fs-xs);
		font-weight: 400;
		line-height: 1.45;
		white-space: normal;
		text-align: left;
		overflow: visible;
	}

	.hint-pop:not(:popover-open) {
		display: none;
	}
</style>

<script>
	import UiButton from '$lib/ui/UiButton/index.js';
	import UiIcon from '$lib/ui/UiIcon/index.js';

	let { open = $bindable(false), title = '', children } = $props();

	function close() {
		open = false;
	}

	function onKey(event) {
		if (event.key === 'Escape') close();
	}
</script>

<svelte:window onkeydown={onKey} />

{#if open}
	<div class="backdrop" role="presentation" onclick={close}></div>
	<div class="panel" role="dialog" aria-modal="true" aria-label={title}>
		<div class="grab" aria-hidden="true"></div>
		<div class="head">
			<h2>{title}</h2>
			<UiButton variant="icon-plain" title="Закрыть" onclick={close}>
				<UiIcon name="close" size={20} />
			</UiButton>
		</div>
		<div class="body">
			{@render children()}
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		background: rgb(0 0 0 / 0.45);
		z-index: 80;
		animation: fade 140ms ease-out;
	}

	.panel {
		position: fixed;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%);
		width: min(480px, calc(100vw - 32px));
		max-height: min(80vh, 640px);
		display: flex;
		flex-direction: column;
		background: var(--c-surface);
		border: 1px solid var(--c-border);
		border-radius: var(--r-lg);
		box-shadow: var(--shadow-lg);
		z-index: 81;
		animation: fade 140ms ease-out;
		overflow: hidden;
	}

	.grab {
		display: none;
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--sp-2);
		padding: var(--sp-3) var(--sp-4);
		border-bottom: 1px solid var(--c-border-subtle);
	}

	.head h2 {
		margin: 0;
		font-size: var(--fs-lg);
		font-weight: 600;
		color: var(--c-text);
	}

	.body {
		padding: var(--sp-4);
		overflow-y: auto;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}

	@media (max-width: 720px) {
		.panel {
			left: 0;
			right: 0;
			top: auto;
			bottom: 0;
			transform: none;
			width: 100%;
			max-height: 85vh;
			border-radius: var(--r-lg) var(--r-lg) 0 0;
			border-bottom: none;
			padding-bottom: env(safe-area-inset-bottom, 0);
			animation: slide-up 180ms ease-out;
		}

		.grab {
			display: block;
			width: 40px;
			height: 4px;
			margin: 8px auto 0;
			border-radius: 999px;
			background: var(--c-border);
			flex: none;
		}
	}

	@keyframes slide-up {
		from {
			transform: translateY(100%);
		}
		to {
			transform: translateY(0);
		}
	}
</style>

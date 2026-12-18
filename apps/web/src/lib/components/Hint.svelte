<script lang="ts">
	/**
	 * A "?" that opens a longer explanation (global/ui.md, "Explaining terms" and "Density"): the
	 * page shows one short line, the rest waits behind the mark. Same look and behavior as Term's
	 * mark; `text` is a message, with its light markup.
	 */
	import { m, rich } from '$lib/i18n';

	let { text, label = m.hint_label() }: { text: string; label?: string } = $props();
	const uid = $props.id();
	const popId = `hint-${uid}`;
	let button: HTMLButtonElement | undefined = $state();
	let pop: HTMLSpanElement | undefined = $state();

	function place(e: ToggleEvent): void {
		if (e.newState !== 'open' || !button || !pop) return;
		const r = button.getBoundingClientRect();
		const left = Math.max(8, Math.min(r.left - 12, window.innerWidth - pop.offsetWidth - 8));
		const below = r.bottom + 6;
		pop.style.left = `${left}px`;
		pop.style.top = `${below + pop.offsetHeight > window.innerHeight - 8 ? Math.max(8, r.top - pop.offsetHeight - 6) : below}px`;
	}
</script>

<button type="button" class="mark" bind:this={button} popovertarget={popId} aria-label={label} title={label}>?</button><span
	class="pop"
	popover="auto"
	id={popId}
	bind:this={pop}
	ontoggle={place}
	role="note">{@html rich(text)}</span
>

<style>
	.mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 0.95rem;
		height: 0.95rem;
		margin-left: 0.25rem;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: transparent;
		color: var(--text-2);
		font-size: 0.65rem;
		font-weight: 600;
		line-height: 1;
		vertical-align: 0.1em;
		cursor: help;
	}
	.mark:hover,
	.mark:focus-visible {
		color: var(--accent);
		border-color: var(--accent);
	}
	.pop {
		position: fixed;
		inset: auto;
		margin: 0;
		max-width: 26rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
		color: var(--text);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.15);
		font-size: 0.875rem;
		font-weight: 400;
		line-height: 1.4;
		white-space: normal;
	}
</style>

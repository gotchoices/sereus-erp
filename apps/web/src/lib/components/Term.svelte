<script lang="ts">
	/**
	 * A catalog term with its explanation within reach (global/ui.md, "Explaining terms").
	 *
	 *   <Term id="family" />                 the term's own name, with a help mark
	 *   <Term id="unit">Unit</Term>          other words, same help
	 *   <Term id="unit" mark />              the help mark alone (beside a label)
	 *
	 * The mark opens the glossary entry (global/glossary.md) in a popover: Escape or a click
	 * elsewhere closes it, and it works from the keyboard. It links to the term in the Guide.
	 * Without JavaScript the popover still opens (the HTML popover attribute).
	 */
	import type { Snippet } from 'svelte';
	import type { TermId } from '$lib/glossary-index';
	import { hasMsg, m, msg, rich } from '$lib/i18n';

	let { id, children, mark = false }: { id: TermId; children?: Snippet; mark?: boolean } = $props();
	const uid = $props.id();
	const popId = `term-${uid}`;
	const name = $derived(msg(`term_${id}`));
	const example = $derived(hasMsg(`term_${id}_example`) ? msg(`term_${id}_example`) : null);

	let button: HTMLButtonElement | undefined = $state();
	let pop: HTMLSpanElement | undefined = $state();

	// Popovers open in the top layer; place this one under its mark, kept on screen.
	function place(e: ToggleEvent): void {
		if (e.newState !== 'open' || !button || !pop) return;
		const r = button.getBoundingClientRect();
		const w = pop.offsetWidth;
		const left = Math.max(8, Math.min(r.left - 12, window.innerWidth - w - 8));
		const below = r.bottom + 6;
		const top = below + pop.offsetHeight > window.innerHeight - 8 ? Math.max(8, r.top - pop.offsetHeight - 6) : below;
		pop.style.left = `${left}px`;
		pop.style.top = `${top}px`;
	}
</script>

<span class="term">{#if !mark}{#if children}{@render children()}{:else}{name}{/if}{/if}<button
		type="button"
		class="mark"
		bind:this={button}
		popovertarget={popId}
		aria-label={m.term_help_label({ term: name })}
		title={m.term_help_label({ term: name })}>?</button
	></span><span class="pop" popover="auto" id={popId} bind:this={pop} ontoggle={place} role="note">
	<strong>{name}</strong>
	<span class="para">{@html rich(msg(`term_${id}_text`))}</span>
	{#if example}<span class="para example">{@html rich(example)}</span>{/if}
	<a href={`/guide#${id}`}>{m.term_more_in_guide()}</a>
</span>

<style>
	.term {
		white-space: nowrap;
	}
	.mark {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 0.95rem;
		height: 0.95rem;
		margin-left: 0.2rem;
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
		max-width: 22rem;
		padding: 0.6rem 0.75rem;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
		color: var(--text);
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.15);
		font-size: 0.875rem;
		font-weight: 400;
		text-align: left;
		white-space: normal;
		line-height: 1.4;
	}
	.pop strong,
	.pop .para {
		display: block;
	}
	.pop .para {
		margin: 0.3rem 0;
	}
	.pop .example {
		color: var(--text-2);
		font-style: italic;
	}
	.pop a {
		font-size: 0.8rem;
	}
</style>

<script lang="ts">
	/**
	 * What comes next, in a sentence, with the control that does it (global/ui.md, "Saying what
	 * comes next"). The text is a message; `children` holds the control.
	 */
	import type { Snippet } from 'svelte';
	import { m, rich } from '$lib/i18n';

	let { text, children }: { text: string; children?: Snippet } = $props();
</script>

<div class="next" role="status">
	<span class="label">{m.next_label()}</span>
	<span class="text">{@html rich(text)}</span>
	{#if children}<span class="control">{@render children()}</span>{/if}
</div>

<style>
	.next {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
		margin: 0.5rem 0 0.75rem;
		padding: 0.45rem 0.75rem;
		border-left: 3px solid var(--accent);
		background: var(--note-bg);
	}
	.label {
		font-weight: 600;
		color: var(--accent);
	}
	.text {
		flex: 1 1 18rem;
	}
	.control {
		display: inline-flex;
		gap: 0.5rem;
	}
</style>

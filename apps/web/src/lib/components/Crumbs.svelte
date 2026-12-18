<script lang="ts">
	/** The path back from a page (global/ui.md, "Orientation"): Families › `a:chan` › Draft. */
	import { m } from '$lib/i18n';

	let { trail }: { trail: Array<{ label: string; href?: string; mono?: boolean }> } = $props();
</script>

<nav class="crumbs" aria-label={m.crumbs_label()}>
	{#each trail as c, i (i)}
		{#if i > 0}<span class="sep" aria-hidden="true">›</span>{/if}
		{#if c.href}<a href={c.href} class:mono={c.mono}>{c.label}</a>{:else}<span class:mono={c.mono} aria-current="page">{c.label}</span>{/if}
	{/each}
</nav>

<style>
	.crumbs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin: 0 0 0.35rem;
		font-size: 0.9rem;
		color: var(--text-2);
	}
</style>

<script lang="ts">
	/**
	 * A partname with what its values mean (global/ui.md, "Showing partnames and values"):
	 * `a:chan(1200,6,75)` with L 1200 mm · N 6 · D 75 mm, from the family's parameters.
	 *
	 * The partname itself is always canonical; the meanings are in the reader's locale. Each value's
	 * parameter description is its tooltip. `stacked` puts the meanings on their own line.
	 */
	import { valueMeanings, type ParamInfo } from '$lib/partname';

	let {
		partname, params, parameters, href = null, stacked = false,
	}: { partname: string; params: string[]; parameters: ParamInfo[] | null | undefined; href?: string | null; stacked?: boolean } = $props();
	const meanings = $derived(valueMeanings(params, parameters ?? []));
</script>

<span class="partname" class:stacked>{#if href}<a class="mono" {href}>{partname}</a>{:else}<span class="mono">{partname}</span>{/if}{#if meanings.length}<span class="values">{#each meanings as v, i (i)}{#if i > 0}<span class="sep">{' · '}</span>{/if}<span title={v.description}><span class="mono var">{v.var}</span>&nbsp;{v.text}</span>{/each}</span>{/if}</span>

<style>
	.values {
		margin-left: 0.6rem;
		color: var(--text-2);
		font-size: 0.85em;
		white-space: nowrap;
	}
	.stacked .values {
		display: block;
		margin-left: 0;
	}
	.var {
		color: var(--text);
	}
</style>

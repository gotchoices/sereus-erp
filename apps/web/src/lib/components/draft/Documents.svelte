<script lang="ts">
	/** Documents, recorded as links (DraftEditor consolidation, "Documents"; story product-02 Q3). */
	import type { DocumentDef } from '@wyatt/core/catalog';
	import { m, msg, rich } from '$lib/i18n';
	import { newDocument } from '$lib/draft';

	let { documents = $bindable() }: { documents: DocumentDef[] } = $props();
	const KINDS = ['drawing', 'cad', 'datasheet', 'label', 'photo', 'other'];
</script>

{#if documents.length === 0}
	<p class="empty">{@html rich(m.draft_docs_empty())} <button type="button" onclick={() => documents.push(newDocument())}>{m.draft_docs_add_first()}</button></p>
{:else}
	<table class="edit">
		<thead><tr><th>{m.col_kind()}</th><th>{m.col_name()}</th><th>{m.draft_docs_link()}</th><th></th></tr></thead>
		<tbody>
			{#each documents as d, i (d.id ?? i)}
				<tr>
					<td>
						<select bind:value={d.kind} aria-label={m.col_kind()}>
							{#each KINDS as k (k)}<option value={k}>{msg(`doc_kind_${k}`)}</option>{/each}
						</select>
					</td>
					<td><input bind:value={d.name} aria-label={m.col_name()} /></td>
					<td><input class="mono wide" bind:value={d.contentRef} aria-label={m.draft_docs_link()} placeholder={m.draft_docs_link_placeholder()} /></td>
					<td class="row-tools"><button type="button" onclick={() => documents.splice(i, 1)} aria-label={m.remove()} title={m.remove()}>✕</button></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<button type="button" onclick={() => documents.push(newDocument())}>{m.draft_docs_add()}</button>
{/if}

<style>
	.empty { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
</style>

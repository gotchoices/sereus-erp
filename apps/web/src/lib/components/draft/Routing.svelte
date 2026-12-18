<script lang="ts">
	/** Routing steps (DraftEditor consolidation, "Routing"). */
	import type { Operation, ProcessDef } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { newProcess } from '$lib/draft';

	let { processes = $bindable(), operations, keep = '' }: { processes: ProcessDef[]; operations: Operation[]; keep?: string } = $props();
	const nextIdx = () => Math.max(0, ...processes.map((p) => p.idx)) + 1;
	function add(): void {
		const last = processes.at(-1);
		const p = newProcess(nextIdx());
		if (last && last.nextIdx === null) last.nextIdx = p.idx;
		processes.push(p);
	}
</script>

{#if processes.length === 0}
	<p class="empty">{@html rich(m.draft_routing_empty())} <button type="button" onclick={add}>{m.draft_routing_add_first()}</button></p>
{:else}
	<table class="edit">
		<thead>
			<tr>
				<th>{m.col_step()}</th><th><Term id="operation">{m.col_operation()}</Term></th><th>{m.col_description()}</th><th>{m.col_then()}</th>
				<th>{m.col_setup()}</th><th>{m.col_labor()}</th><th>{m.col_machine()}</th><th></th>
			</tr>
		</thead>
		<tbody>
			{#each processes as p, i (p.idx)}
				<tr>
					<td class="order">{p.idx}</td>
					<td>
						<select bind:value={p.operationCode} aria-label={m.col_operation()}>
							<option value="">{m.draft_choose()}</option>
							{#each operations as o (o.code)}<option value={o.code}>{o.code}: {o.description}</option>{/each}
						</select>
						{#if !p.operationCode}<div class="error small">{m.rule_ProcessOperation()}</div>{/if}
					</td>
					<td><input bind:value={p.description} aria-label={m.col_description()} placeholder={m.draft_routing_description_placeholder()} /></td>
					<td>
						<select bind:value={p.nextIdx} aria-label={m.col_then()}>
							<option value={null}>{m.def_end()}</option>
							{#each processes.filter((q) => q.idx !== p.idx) as q (q.idx)}<option value={q.idx}>{m.draft_routing_step({ idx: q.idx })}</option>{/each}
						</select>
					</td>
					<td><input class="mono short" bind:value={p.setupTime} aria-label={m.col_setup()} /></td>
					<td><input class="mono short" bind:value={p.laborPerUnit} aria-label={m.col_labor()} /></td>
					<td><input class="mono short" bind:value={p.machinePerUnit} aria-label={m.col_machine()} /></td>
					<td class="row-tools"><button type="button" onclick={() => processes.splice(i, 1)} aria-label={m.remove()} title={m.remove()}>✕</button></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="muted small">{@html rich(m.def_times_note())} {@html rich(m.draft_routing_operations({ href: `/product/reference${keep ? `?${keep}` : ''}#operations` }))}</p>
	<button type="button" onclick={add}>{m.draft_routing_add()}</button>
{/if}

<style>
	.empty { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
</style>

<script lang="ts">
	/** Notes and QC checks, grouped by step (DraftEditor consolidation, "Notes and QC"). */
	import type { DocumentDef, Measure, NoteDef, ProcessDef } from '@wyatt/core/catalog';
	import { m, rich } from '$lib/i18n';
	import { newNote } from '$lib/draft';
	import { noteType } from '$lib/words';

	let { notes = $bindable(), processes, documents }: { notes: NoteDef[]; processes: ProcessDef[]; documents: DocumentDef[] } = $props();

	type Kind = 'none' | 'range' | 'passfail';
	const kindOf = (x: Measure | null): Kind => (!x ? 'none' : 'passfail' in x ? 'passfail' : 'range');
	function setKind(n: NoteDef, k: Kind): void {
		n.measure = k === 'none' ? null : k === 'passfail' ? { name: n.measure?.name ?? '', passfail: true } : { name: n.measure?.name ?? '', units: '', nominal: null, min: null, max: null };
	}
	const orphans = $derived(notes.filter((n) => !processes.some((p) => p.idx === n.processIdx)));
</script>

{#if processes.length === 0}
	<p class="muted">{m.draft_notes_no_steps()}</p>
{:else}
	{#if notes.length === 0}<p class="muted">{@html rich(m.draft_notes_empty())}</p>{/if}
	{#each processes as p (p.idx)}
		<div class="step">
			<h4>{m.draft_notes_step({ idx: p.idx, op: p.operationCode })}{p.description ? `: ${p.description}` : ''}</h4>
			{#each notes as n, i (i)}
				{#if n.processIdx === p.idx}
					<div class="note">
						<select bind:value={n.type} aria-label={m.col_type()} onchange={() => n.type !== 'qc' && (n.measure = null)}>
							<option value="step">{noteType('step')}</option><option value="fig">{noteType('fig')}</option><option value="qc">{noteType('qc')}</option>
						</select>
						<textarea rows="2" bind:value={n.body} aria-label={m.draft_notes_text()} placeholder={n.type === 'qc' ? m.draft_notes_qc_placeholder() : m.draft_notes_placeholder()}></textarea>
						<select bind:value={n.documentId} aria-label={m.def_documents()}>
							<option value={null}>{m.draft_notes_no_document()}</option>
							{#each documents as d (d.id)}<option value={d.id}>{d.name || d.kind}</option>{/each}
						</select>
						<button type="button" onclick={() => notes.splice(i, 1)} aria-label={m.remove()} title={m.remove()}>✕</button>
						{#if n.type === 'qc'}
							{@const kind = kindOf(n.measure)}
							<div class="measure">
								<select value={kind} onchange={(e) => setKind(n, e.currentTarget.value as Kind)} aria-label={m.draft_notes_measurement()}>
									<option value="none">{m.draft_notes_measure_none()}</option><option value="range">{m.draft_notes_measure_range()}</option><option value="passfail">{m.def_pass_fail()}</option>
								</select>
								{#if n.measure}
									<input class="mid" bind:value={n.measure.name} placeholder={m.draft_notes_measure_name()} aria-label={m.draft_notes_measure_name()} />
									{#if 'units' in n.measure}
										<input class="tiny" bind:value={n.measure.units} placeholder="mm" aria-label={m.col_unit()} />
										<input class="short" type="number" step="any" bind:value={n.measure.nominal} placeholder={m.draft_notes_nominal()} aria-label={m.draft_notes_nominal()} />
										<input class="short" type="number" step="any" bind:value={n.measure.min} placeholder={m.col_min()} aria-label={m.col_min()} />
										<input class="short" type="number" step="any" bind:value={n.measure.max} placeholder={m.col_max()} aria-label={m.col_max()} />
									{/if}
								{/if}
							</div>
						{/if}
					</div>
				{/if}
			{/each}
			<button type="button" onclick={() => notes.push(newNote(p.idx))}>{m.draft_notes_add()}</button>
		</div>
	{/each}
{/if}
{#if orphans.length}<p class="error small">{m.draft_notes_orphans({ n: orphans.length })}</p>{/if}

<style>
	.step { margin-bottom: 0.75rem; }
	h4 { margin: 0.4rem 0; font-size: 0.95rem; }
	.note { display: flex; flex-wrap: wrap; gap: 0.4rem; align-items: flex-start; margin-bottom: 0.4rem; }
	.note textarea { flex: 1; min-width: 20rem; }
	.measure { flex-basis: 100%; display: flex; gap: 0.4rem; padding-left: 6.5rem; }
</style>

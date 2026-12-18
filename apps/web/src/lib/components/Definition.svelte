<script lang="ts">
	/**
	 * A family's definition, read-only: FamilyDetail (the current definition), VersionView, and
	 * the Guide's worked example, so the example looks exactly like the screens. Same sections as
	 * DraftEditor. Sections with nothing in them are named together in one line at the end
	 * (global/ui.md, "Saying what comes next").
	 */
	import type { DraftDefinition, NoteDef } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { list, m, num, rich } from '$lib/i18n';
	import { familyHref } from '$lib/links';
	import { pattern } from '$lib/partname';
	import { explodeDefault, noteType, paramType } from '$lib/words';

	type Def = Pick<DraftDefinition, 'spec' | 'familyScript' | 'priceFormula' | 'explodeDefault' | 'parameters' | 'lines' | 'processes'> & {
		notes: Array<NoteDef & { id?: string }>;
		documents: Array<{ id?: string; kind: string; name: string; contentRef: string }>;
	};
	let {
		v, base, keep = '', operations = {}, components = {}, links = true, showMissing = true,
	}: {
		v: Def;
		base: string;
		keep?: string;
		/** Operation descriptions by code. */
		operations?: Record<string, string>;
		/** Component families by base: their unit and description. */
		components?: Record<string, { unitCode: string; description: string }>;
		/** Whether component names link to their families (not in the Guide's example). */
		links?: boolean;
		/** Whether to name the sections with nothing in them. */
		showMissing?: boolean;
	} = $props();

	const docName = (id: string | null) => (id ? (v.documents.find((d) => d.id === id)?.name ?? '') : '');
	const notesOf = (idx: number) => v.notes.filter((n) => n.processIdx === idx);
	// "then" is only worth a column when the steps do not simply follow one another.
	const chain = $derived(v.processes.every((p, i) => p.nextIdx === (v.processes[i + 1]?.idx ?? null)));
	const missing: string[] = $derived(
		[
			!v.spec && m.def_none_spec(),
			v.parameters.length === 0 && m.def_none_parameters(),
			v.lines.length === 0 && m.def_none_lines(),
			v.processes.length === 0 && m.def_none_routing(),
			v.processes.length > 0 && v.notes.length === 0 && m.def_none_notes(),
			v.documents.length === 0 && m.def_none_documents(),
		].filter((s) => typeof s === 'string'),
	);
	// Choices in a sensible order: numerically when they are all numbers (the model sorts them as text).
	const choices = <T extends { value: string }>(a: T[]) =>
		a.every((x) => Number.isFinite(Number(x.value))) ? [...a].sort((x, y) => Number(x.value) - Number(y.value)) : a;
	const range = (min: number | null, max: number | null) =>
		min !== null && max !== null ? m.def_range({ min: num(min), max: num(max) }) : min !== null ? m.def_min({ min: num(min) }) : max !== null ? m.def_max({ max: num(max) }) : '';
</script>

{#if v.spec}
	<section>
		<h3><Term id="spec">{m.def_spec()}</Term></h3>
		<p class="spec">{v.spec}</p>
	</section>
{/if}
{#if v.explodeDefault !== 'none' || v.familyScript || v.priceFormula}
	<p class="muted small">
		{m.def_explode()}: {explodeDefault(v.explodeDefault)}{#if v.familyScript} · {m.def_has_script()}{/if}{#if v.priceFormula} · {m.def_price()}: <code>{v.priceFormula}</code>{/if}
	</p>
{/if}

{#if v.parameters.length}
	<section>
		<h3><Term id="parameter">{m.def_parameters()}</Term></h3>
		<p class="muted small"><Term id="partname">{m.def_partnames()}</Term>: <code>{pattern(base, v.parameters)}</code></p>
		<table>
			<thead>
				<tr><th></th><th>{m.col_name()}</th><th>{m.col_meaning()}</th><th><Term id="parameter_type">{m.col_type()}</Term></th><th><Term id="unit">{m.col_unit()}</Term></th><th>{m.col_allowed()}</th><th><Term id="default">{m.col_default()}</Term></th></tr>
			</thead>
			<tbody>
				{#each v.parameters as p, i (i)}
					<tr>
						<td class="order">{i + 1}</td>
						<td class="mono">{p.var}</td>
						<td>{p.description}</td>
						<td>{paramType(p.type)}</td>
						<td class="mono">{p.unitCode ?? ''}</td>
						<td>
							{#if p.type === 'enum'}
								{#each choices(p.allowed) as a, j (j)}{#if j > 0}{', '}{/if}<code>{a.value}</code>{#if a.description && a.description !== a.value}&nbsp;<span class="muted">({a.description})</span>{/if}{/each}
							{:else}{range(p.min, p.max)}{/if}
						</td>
						<td class="mono">{p.defaultValue ?? ''}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{/if}

{#if v.lines.length}
	<section>
		<h3><Term id="bom_line">{m.def_lines()}</Term></h3>
		<table>
			<thead>
				<tr><th></th><th>{m.col_component()}</th><th><Term id="expression">{m.col_qty_per()}</Term></th><th><Term id="condition">{m.col_when()}</Term></th><th>{m.col_step()}</th><th>{m.col_comment()}</th></tr>
			</thead>
			<tbody>
				{#each v.lines as l, i (i)}
					{@const c = components[l.component]}
					<tr>
						<td class="order">{i + 1}</td>
						<td>
							<span class="mono">{#if links}<a href={familyHref(l.component, keep)}>{l.component}</a>{:else}{l.component}{/if}{l.childParams.length ? `(${l.childParams.join(', ')})` : ''}</span>
							{#if c}<span class="muted small">{c.description}</span>{/if}
							{#if l.childVer}<span class="muted small">{m.def_pinned({ ver: l.childVer })}</span>{/if}
						</td>
						<td><code>{l.qty}</code>{#if c} <span class="muted small">{c.unitCode}</span>{/if}</td>
						<td>{#if l.when}<code>{l.when}</code>{:else}<span class="muted small">{m.def_always()}</span>{/if}</td>
						<td>{l.processIdx ?? ''}</td>
						<td>{l.comment ?? ''}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{/if}

{#if v.processes.length}
	<section>
		<h3><Term id="routing">{m.def_routing()}</Term></h3>
		<table>
			<thead>
				<tr>
					<th>{m.col_step()}</th><th><Term id="operation">{m.col_operation()}</Term></th><th>{m.col_description()}</th>
					{#if !chain}<th>{m.col_then()}</th>{/if}
					<th>{m.col_setup()}</th><th>{m.col_labor()}</th><th>{m.col_machine()}</th>
				</tr>
			</thead>
			<tbody>
				{#each v.processes as p (p.idx)}
					<tr>
						<td class="order">{p.idx}</td>
						<td><span class="mono">{p.operationCode}</span>{#if operations[p.operationCode]} <span class="muted small">{operations[p.operationCode]}</span>{/if}</td>
						<td>{p.description ?? ''}</td>
						{#if !chain}<td>{p.nextIdx ?? m.def_end()}</td>{/if}
						<td class="mono">{p.setupTime ?? ''}</td><td class="mono">{p.laborPerUnit ?? ''}</td><td class="mono">{p.machinePerUnit ?? ''}</td>
					</tr>
					{#each notesOf(p.idx) as n, k (k)}
						<tr class="note">
							<td></td>
							<td colspan={chain ? 5 : 6}>
								<span class="kind">{#if n.type === 'qc'}<Term id="qc_check">{noteType(n.type)}</Term>{:else}{noteType(n.type)}{/if}</span>
								{n.body}
								{#if n.measure}
									<span class="muted">
										· {n.measure.name}{#if 'passfail' in n.measure}: {m.def_pass_fail()}{:else}: {m.def_measure({ nominal: num(n.measure.nominal), units: n.measure.units, min: num(n.measure.min), max: num(n.measure.max) })}{/if}
									</span>
								{/if}
								{#if n.documentId}<span class="muted"> · {m.def_see({ doc: docName(n.documentId) })}</span>{/if}
							</td>
						</tr>
					{/each}
				{/each}
			</tbody>
		</table>
		<p class="muted small">{@html rich(m.def_times_note())}</p>
	</section>
{/if}

{#if v.documents.length}
	<section>
		<h3>{m.def_documents()}</h3>
		<ul>{#each v.documents as d, i (i)}<li>{d.kind}: {d.name} <span class="mono muted">{d.contentRef}</span></li>{/each}</ul>
	</section>
{/if}

{#if showMissing && missing.length}
	<p class="muted small none">{m.def_none({ list: list(missing) })}</p>
{/if}

<style>
	section { margin-top: 1rem; }
	h3 { font-size: 1rem; margin: 0 0 0.35rem; }
	.spec { white-space: pre-wrap; margin: 0; max-width: 60rem; }
	td .small { display: block; }
	tr.note td { border-bottom: none; padding-top: 0; font-size: 0.9rem; }
	.kind { font-weight: 600; margin-right: 0.3rem; }
	.none { margin-top: 0.75rem; }
</style>

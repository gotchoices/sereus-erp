<script lang="ts">
	/** ReferenceData (design/generated/web/screens/ReferenceData.md). */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';
	import Term from '$lib/components/Term.svelte';
	import { m, num, rich } from '$lib/i18n';
	import { familiesHref } from '$lib/links';
	import { CLASS_KINDS, DIMENSIONS, classKind, dimension } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const keep = $derived(data.keep);
	const act = (name: string) => `?/${name}${keep ? `&${keep}` : ''}`;

	// Rows changed since they were last saved, by form id; the row's Save is enabled for those.
	let changed: Record<string, boolean> = $state({});
	let saved: string | null = $state(null);
	const mark = (id: string) => () => { changed[id] = true; saved = null; };
	const submit = (id: string) => () => async ({ result, update }: { result: { type: string }; update: (o?: { reset?: boolean }) => Promise<void> }) => {
		if (result.type === 'success') { changed[id] = false; saved = id; }
		await update({ reset: result.type === 'success' && id.endsWith(':new') });
	};
	const errorAt = (key: string) => (form && 'at' in form && form.at === key ? form.error : null);

	const kinds = CLASS_KINDS.map((k) => [k, msg_kind(k)] as const);
	function msg_kind(k: (typeof CLASS_KINDS)[number]): string {
		return k === 'part' ? m.ref_kind_part() : k === 'package' ? m.ref_kind_package() : m.ref_kind_custom();
	}
	/** Families using an entry, listed (product-05: a count leads to those families). */
	const withFilter = (q: string) => `${familiesHref()}?${q}&status=all${keep ? `&${keep}` : ''}`;
	const unitUse = (code: string) => data.usage.units[code] ?? 0;
	const classUse = (prefix: string) => data.usage.classes[prefix] ?? 0;
	const opUse = (code: string) => data.usage.operations[code] ?? 0;
</script>

<svelte:head><title>{m.ref_title()} · WyattERP</title></svelte:head>

<h1>{m.ref_title()}</h1>
<p class="intro muted">{@html rich(m.ref_intro())}</p>

{#if data.error}
	<p class="error" role="alert">{data.error}</p>
{:else}
	<!-- One form per row; the row's inputs join it by id (a form cannot sit inside a table row). -->
	{#each [...data.units.map((u) => `unit:${u.code}`), 'unit:new'] as id (id)}
		<form id={id} method="POST" action={act('unit')} use:enhance={submit(id)}>{#if id.endsWith(':new')}<input type="hidden" name="mode" value="new" />{/if}</form>
	{/each}
	{#each [...data.classes.map((c) => `class:${c.prefix}`), 'class:new'] as id (id)}
		<form id={id} method="POST" action={act('class')} use:enhance={submit(id)}>{#if id.endsWith(':new')}<input type="hidden" name="mode" value="new" />{/if}</form>
	{/each}
	{#each [...data.operations.map((o) => `operation:${o.code}`), 'operation:new'] as id (id)}
		<form id={id} method="POST" action={act('operation')} use:enhance={submit(id)}>{#if id.endsWith(':new')}<input type="hidden" name="mode" value="new" />{/if}</form>
	{/each}

	<section>
		<h2 id="units"><Term id="unit">{m.ref_units()}</Term></h2>
		<p class="explain">{@html rich(m.ref_units_explain())}</p>
		<table class="edit">
			<thead><tr><th>{m.ref_code()}</th><th>{m.col_name()}</th><th><Term id="dimension">{m.ref_dimension()}</Term></th><th><Term id="decimal_places">{m.ref_decimals()}</Term></th><th><Term id="conversion">{m.ref_conversion()}</Term></th><th>{m.ref_used_by()}</th><th></th></tr></thead>
			<tbody>
				{#each data.units as u (u.code)}
					{@const id = `unit:${u.code}`}
					{@const inUse = unitUse(u.code) > 0}
					<tr oninput={mark(id)} onchange={mark(id)}>
						<td class="mono">{u.code}<input type="hidden" name="code" value={u.code} form={id} /></td>
						<td><input name="name" value={u.name} form={id} aria-label={m.col_name()} /></td>
						<td><select name="dimension" value={u.dimension} form={id} aria-label={m.ref_dimension()}>{#each DIMENSIONS as d (d)}<option value={d}>{dimension(d)}</option>{/each}</select></td>
						<td>
							<input class="tiny" name="scale" type="number" min="0" max="9" value={u.scale} form={id} aria-label={m.ref_decimals()} readonly={inUse}
								title={inUse ? m.rule_UnitScaleFixed() : ''} />
							{#if inUse}<span class="lock" title={m.rule_UnitScaleFixed()}>{m.ref_locked()}</span>{/if}
						</td>
						<td class="factor">
							<input class="tiny" name="factorNum" value={u.factorNum ?? ''} form={id} aria-label={m.ref_factor_num()} inputmode="numeric" />
							/ <input class="tiny" name="factorDen" value={u.factorDen ?? ''} form={id} aria-label={m.ref_factor_den()} inputmode="numeric" />
						</td>
						<td>{#if unitUse(u.code)}<a href={withFilter(`unit=${encodeURIComponent(u.code)}`)} title={m.ref_show_families()}>{num(unitUse(u.code))}</a>{/if}</td>
						<td class="row-tools">
							<button type="submit" form={id} disabled={!changed[id]}>{m.ref_save()}</button>
							{#if saved === id}<span class="muted small" role="status">{m.ref_saved()}</span>{/if}
						</td>
					</tr>
					{#if errorAt(id)}<tr><td></td><td colspan="6" class="error small"><span role="alert">{@html rich(errorAt(id) ?? '')}</span></td></tr>{/if}
				{/each}
				<tr class="new" oninput={mark('unit:new')}>
					<td><input class="mono tiny" name="code" form="unit:new" placeholder="kg" aria-label={m.ref_new_unit_code()} /></td>
					<td><input name="name" form="unit:new" placeholder={m.ref_unit_name_placeholder()} aria-label={m.ref_new_unit_name()} /></td>
					<td><select name="dimension" form="unit:new" aria-label={m.ref_dimension()}>{#each DIMENSIONS as d (d)}<option value={d}>{dimension(d)}</option>{/each}</select></td>
					<td><input class="tiny" name="scale" type="number" min="0" max="9" value="0" form="unit:new" aria-label={m.ref_decimals()} /></td>
					<td class="factor">
						<input class="tiny" name="factorNum" form="unit:new" aria-label={m.ref_factor_num()} inputmode="numeric" />
						/ <input class="tiny" name="factorDen" form="unit:new" aria-label={m.ref_factor_den()} inputmode="numeric" />
					</td>
					<td></td>
					<td class="row-tools"><button type="submit" form="unit:new" disabled={!changed['unit:new']}>{m.ref_add()}</button></td>
				</tr>
				{#if errorAt('unit:new')}<tr><td></td><td colspan="6" class="error small"><span role="alert">{@html rich(errorAt('unit:new') ?? '')}</span></td></tr>{/if}
			</tbody>
		</table>
		<p class="muted small">{@html rich(m.ref_units_hint())} {m.ref_code_permanent()}</p>
	</section>

	<section>
		<h2 id="classes"><Term id="class">{m.ref_classes()}</Term></h2>
		<p class="explain">{@html rich(m.ref_classes_explain())}</p>
		<table class="edit">
			<thead><tr><th>{m.ref_prefix()}</th><th>{m.col_name()}</th><th><Term id="class_kind">{m.col_kind()}</Term></th><th>{m.ref_storage()}</th><th>{m.ref_families()}</th><th></th></tr></thead>
			<tbody>
				{#each data.classes as c (c.prefix)}
					{@const id = `class:${c.prefix}`}
					{@const inUse = classUse(c.prefix) > 0}
					<tr oninput={mark(id)} onchange={mark(id)}>
						<td class="mono">{c.prefix}<input type="hidden" name="prefix" value={c.prefix} form={id} /></td>
						<td><input name="name" value={c.name} form={id} aria-label={m.col_name()} /></td>
						<td>
							{#if inUse}
								<input type="hidden" name="kind" value={c.kind} form={id} />
								<span title={m.rule_ClassKindFixed()}>{classKind(c.kind)}</span> <span class="lock" title={m.rule_ClassKindFixed()}>{m.ref_locked()}</span>
							{:else}
								<select name="kind" value={c.kind} form={id} aria-label={m.col_kind()}>{#each kinds as [k, label] (k)}<option value={k}>{label}</option>{/each}</select>
							{/if}
						</td>
						<td><input name="storageNotes" value={c.storageNotes ?? ''} form={id} aria-label={m.ref_storage()} /></td>
						<td>{#if classUse(c.prefix)}<a href={withFilter(`class=${encodeURIComponent(c.prefix)}`)} title={m.ref_show_families()}>{num(classUse(c.prefix))}</a>{/if}</td>
						<td class="row-tools">
							<button type="submit" form={id} disabled={!changed[id]}>{m.ref_save()}</button>
							{#if saved === id}<span class="muted small" role="status">{m.ref_saved()}</span>{/if}
						</td>
					</tr>
					{#if errorAt(id)}<tr><td></td><td colspan="5" class="error small"><span role="alert">{@html rich(errorAt(id) ?? '')}</span></td></tr>{/if}
				{/each}
				<tr class="new" oninput={mark('class:new')}>
					<td><input class="mono tiny" name="prefix" maxlength="1" form="class:new" placeholder="x" aria-label={m.ref_new_class_prefix()} /></td>
					<td><input name="name" form="class:new" placeholder={m.ref_class_name_placeholder()} aria-label={m.ref_new_class_name()} /></td>
					<td><select name="kind" form="class:new" aria-label={m.col_kind()}>{#each kinds as [k, label] (k)}<option value={k}>{label}</option>{/each}</select></td>
					<td><input name="storageNotes" form="class:new" aria-label={m.ref_storage()} /></td>
					<td></td>
					<td class="row-tools"><button type="submit" form="class:new" disabled={!changed['class:new']}>{m.ref_add()}</button></td>
				</tr>
				{#if errorAt('class:new')}<tr><td></td><td colspan="5" class="error small"><span role="alert">{@html rich(errorAt('class:new') ?? '')}</span></td></tr>{/if}
			</tbody>
		</table>
		<p class="muted small">{m.ref_prefix_permanent()}</p>
	</section>

	<section>
		<h2 id="operations"><Term id="operation">{m.ref_operations()}</Term></h2>
		<p class="explain">{@html rich(m.ref_operations_explain())}</p>
		<table class="edit narrow">
			<thead><tr><th>{m.ref_code()}</th><th>{m.col_description()}</th><th>{m.ref_steps()}</th><th></th></tr></thead>
			<tbody>
				{#each data.operations as o (o.code)}
					{@const id = `operation:${o.code}`}
					<tr oninput={mark(id)}>
						<td class="mono">{o.code}<input type="hidden" name="code" value={o.code} form={id} /></td>
						<td><input name="description" value={o.description} form={id} aria-label={m.col_description()} /></td>
						<td class="muted">{opUse(o.code) ? num(opUse(o.code)) : ''}</td>
						<td class="row-tools">
							<button type="submit" form={id} disabled={!changed[id]}>{m.ref_save()}</button>
							{#if saved === id}<span class="muted small" role="status">{m.ref_saved()}</span>{/if}
						</td>
					</tr>
					{#if errorAt(id)}<tr><td></td><td colspan="3" class="error small"><span role="alert">{@html rich(errorAt(id) ?? '')}</span></td></tr>{/if}
				{/each}
				<tr class="new" oninput={mark('operation:new')}>
					<td><input class="mono short" name="code" form="operation:new" placeholder="weld" aria-label={m.ref_new_op_code()} /></td>
					<td><input name="description" form="operation:new" placeholder={m.ref_op_placeholder()} aria-label={m.ref_new_op_description()} /></td>
					<td></td>
					<td class="row-tools"><button type="submit" form="operation:new" disabled={!changed['operation:new']}>{m.ref_add()}</button></td>
				</tr>
				{#if errorAt('operation:new')}<tr><td></td><td colspan="3" class="error small"><span role="alert">{@html rich(errorAt('operation:new') ?? '')}</span></td></tr>{/if}
			</tbody>
		</table>
		<p class="muted small">{m.ref_code_permanent()}</p>
	</section>
{/if}

<style>
	section { margin-top: 1.25rem; max-width: 70rem; }
	h2 { font-size: 1.05rem; margin: 0 0 0.4rem; }
	table.narrow { max-width: 44rem; }
	.intro { margin: -0.4rem 0 0.5rem; max-width: 56rem; }
	.explain { margin: 0 0 0.5rem; font-size: 0.9rem; color: var(--text-2); max-width: 60rem; }
	.lock { font-size: 0.75rem; color: var(--text-2); }
	td.factor { white-space: nowrap; }
	td.factor input { width: 4.5rem; }
	tr.new td { border-bottom: none; padding-top: 0.5rem; }
</style>

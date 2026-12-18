<script lang="ts">
	/** BOM lines, in evaluation order (DraftEditor consolidation, "BOM lines"). */
	import type { BomLineDef, ParameterDef, ProcessDef } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { familyHref } from '$lib/links';
	import { move, newLine } from '$lib/draft';
	import { pattern } from '$lib/partname';

	type Child = { unitCode: string; description: string; parameters: ParameterDef[] };
	let {
		lines = $bindable(), processes, components, keep, unitCode, vars,
	}: {
		lines: BomLineDef[];
		processes: ProcessDef[];
		components: { base: string; description: string }[];
		keep: string;
		unitCode: string;
		/** This family's parameter names, which expressions may use. */
		vars: string[];
	} = $props();

	// Each component's unit and parameters (its current version), fetched once per base.
	let children: Record<string, Child | { error: string }> = $state({});
	async function lookup(base: string): Promise<void> {
		if (!base || children[base]) return;
		try {
			const r = await fetch(`/product/api/params?base=${encodeURIComponent(base)}${keep ? `&${keep}` : ''}`);
			const body = await r.json();
			children[base] = body.ok ? { unitCode: body.unitCode, description: body.description, parameters: body.parameters } : { error: body.error };
		} catch {
			// Not known yet; the save or release check will say.
		}
	}
	$effect(() => {
		for (const l of lines) void lookup(l.component);
	});
	/** A newly chosen component starts with its own parameter names, often the right expressions. */
	function fit(l: BomLineDef): void {
		const c = children[l.component];
		if (c && 'parameters' in c) l.childParams = c.parameters.map((d, k) => l.childParams[k] ?? d.var);
	}
	const stepGone = (l: BomLineDef) => l.processIdx !== null && !processes.some((p) => p.idx === l.processIdx);
	/**
	 * Names in a line's expressions that are not this family's parameters: a warning, since
	 * expressions are not checked until the BOM engine exists (story product-02 Q1).
	 */
	function unknownNames(l: BomLineDef): string[] {
		const names = new Set<string>();
		for (const e of [...l.childParams, l.qty, l.when ?? '']) {
			for (const x of e.matchAll(/[A-Za-z_][A-Za-z0-9_]*(?!\s*\()/g)) if (!vars.includes(x[0])) names.add(x[0]);
		}
		return [...names];
	}
	let open: Record<number, boolean> = $state({});
	function add(): void {
		lines.push(newLine());
	}
</script>

<datalist id="component-families">
	{#each components as c (c.base)}<option value={c.base}>{c.description}</option>{/each}
</datalist>

{#if lines.length === 0}
	<p class="empty">{@html rich(m.draft_lines_empty())} <button type="button" onclick={add}>{m.draft_lines_add_first()}</button></p>
{:else}
	<table class="edit">
		<thead>
			<tr>
				<th></th><th>{m.col_component()}</th><th>{m.draft_col_values()}</th><th><Term id="expression">{m.col_qty_per()}</Term></th>
				<th><Term id="condition">{m.col_when()}</Term></th><th>{m.col_step()}</th><th>{m.col_comment()}</th><th></th>
			</tr>
		</thead>
		<tbody>
			{#each lines as l, i (i)}
				{@const c = children[l.component]}
				<tr>
					<td class="order">{i + 1}</td>
					<td>
						<input class="mono mid" list="component-families" bind:value={l.component} aria-label={m.col_component()}
							onchange={async () => { await lookup(l.component); fit(l); }} placeholder="b:pipe" />
						{#if c && 'error' in c}<div class="error small">{c.error}</div>
						{:else if c}<div class="muted small">{c.description} · <a href={familyHref(l.component, keep)} target="_blank" rel="noopener">{pattern(l.component, c.parameters)}</a></div>{/if}
					</td>
					<td>
						{#if c && 'parameters' in c}
							{#if c.parameters.length === 0}<span class="muted small">{m.draft_lines_no_values()}</span>{/if}
							{#each c.parameters as d, k (k)}
								<label class="param" title={d.description}>
									<span class="small"><span class="mono">{d.var}</span> <span class="muted">{d.description}</span></span>
									<input class="mono short" bind:value={l.childParams[k]} aria-label={m.draft_lines_value_for({ v: d.var, base: l.component })} />
								</label>
							{/each}
						{:else}
							<input class="mono" value={l.childParams.join(', ')} aria-label={m.draft_col_values()}
								onchange={(e) => (l.childParams = e.currentTarget.value.split(',').map((s) => s.trim()).filter(Boolean))} />
						{/if}
					</td>
					<td>
						<input class="mono short" bind:value={l.qty} aria-label={m.col_qty_per()} />
						{#if c && 'unitCode' in c}<div class="muted small">{m.draft_lines_qty_unit({ unit: c.unitCode, per: unitCode })}</div>{/if}
					</td>
					<td><input class="mono mid" bind:value={l.when} aria-label={m.col_when()} placeholder={m.def_always()} /></td>
					<td>
						<select bind:value={l.processIdx} aria-label={m.col_step()}>
							<option value={null}>{m.draft_none()}</option>
							{#each processes as p (p.idx)}<option value={p.idx}>{p.idx} {p.operationCode}</option>{/each}
							{#if stepGone(l)}<option value={l.processIdx}>{m.draft_lines_step_removed({ idx: l.processIdx ?? 0 })}</option>{/if}
						</select>
						{#if stepGone(l)}<div class="error small">{m.draft_lines_step_gone({ idx: l.processIdx ?? 0 })}</div>{/if}
					</td>
					<td><input bind:value={l.comment} aria-label={m.col_comment()} /></td>
					<td class="row-tools">
						<button type="button" onclick={() => (open[i] = !open[i])} aria-label={m.draft_more()} title={m.draft_lines_more_title()}>⋯</button>
						<button type="button" onclick={() => move(lines, i, -1)} disabled={i === 0} aria-label={m.move_up()} title={m.move_up()}>↑</button>
						<button type="button" onclick={() => move(lines, i, 1)} disabled={i === lines.length - 1} aria-label={m.move_down()} title={m.move_down()}>↓</button>
						<button type="button" onclick={() => lines.splice(i, 1)} aria-label={m.remove()} title={m.remove()}>✕</button>
					</td>
				</tr>
				{@const unknown = unknownNames(l)}
				{#if unknown.length}
					<tr class="sub issue"><td></td><td colspan="7" class="warn small">{@html rich(m.draft_lines_unknown({ names: unknown.map((x) => `\`${x}\``).join(', '), vars: vars.length ? vars.map((x) => `\`${x}\``).join(', ') : m.draft_none() }))}</td></tr>
				{/if}
				{#if open[i]}
					<tr class="sub">
						<td></td>
						<td colspan="7" class="more">
							<label>{m.draft_lines_script()} <textarea class="mono" rows="3" bind:value={l.script}></textarea></label>
							<label>{m.draft_lines_pinned()} <input class="short" type="number" min="1" bind:value={l.childVer} placeholder={m.draft_lines_pinned_placeholder()} /></label>
						</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
	<p class="muted small">{@html rich(m.draft_lines_hint())}</p>
	<button type="button" onclick={add}>{m.draft_lines_add()}</button>
{/if}

<style>
	.empty { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
	.more { display: flex; gap: 1rem; }
	tr.issue td { border-bottom: none; padding-top: 0; }
	.warn { color: var(--draft); }
	.more label { display: flex; flex-direction: column; gap: 0.2rem; }
</style>

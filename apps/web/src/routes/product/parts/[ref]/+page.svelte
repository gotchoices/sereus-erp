<script lang="ts">
	/** PartDetail (design/generated/web/screens/PartDetail.md): one part, what its values mean, its number and stock policy. */
	import { enhance } from '$app/forms';
	import { formatScaled } from '@wyatt/domain';
	import type { ActionData, PageData } from './$types';
	import Crumbs from '$lib/components/Crumbs.svelte';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { familyHref, partsHref, versionHref } from '$lib/links';
	import { valueMeanings } from '$lib/partname';
	import { PART_STATUSES, TRACKINGS, partStatus, tracking } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const p = $derived(data.part);
	const f = $derived(data.family);
	const keep = $derived(data.keep);
	const scale = $derived(data.unit?.scale ?? 0);
	const qty = (v: number | null) => (v === null ? '' : formatScaled(v, scale));
	const act = (name: string) => `?/${name}${keep ? `&${keep}` : ''}`;
	const meanings = $derived(valueMeanings(p.params, data.parameters));
	let busy = $state(false);
	let asking = $state(false);
	const done = () => {
		busy = true;
		return async ({ update }: { update: (o?: { reset?: boolean }) => Promise<void> }) => {
			busy = false;
			asking = false;
			await update({ reset: false });
		};
	};
</script>

<svelte:head><title>{p.pnum !== null ? `${p.partname} (${p.pnum})` : p.partname} · WyattERP</title></svelte:head>

<Crumbs trail={[{ label: m.parts_title(), href: partsHref(keep) }, { label: p.partname, mono: true }]} />

<header>
	<h1 class="mono">{p.partname}</h1>
	<p class="desc">{f.description}</p>
	<p class="facts muted">
		<Term id="part">{m.part_a_part()}</Term>{' '}{m.part_of_family()}
		<a class="mono" href={familyHref(f.base, keep)}>{f.base}</a>
		{#if f.currentVer !== null}· {m.part_defined_by()} <a class="mono" href={versionHref(f.base, f.currentVer, keep)}>{f.base}.{f.currentVer}</a>{/if}
	</p>
</header>

{#if meanings.length}
	<section>
		<h2><Term id="parameter">{m.part_values()}</Term></h2>
		<table class="values">
			<tbody>
				{#each meanings as v, i (i)}
					<tr><td class="mono">{v.var}</td><td>{v.description}</td><td><strong>{v.text}</strong></td></tr>
				{/each}
			</tbody>
		</table>
	</section>
{/if}

<section class="number">
	<h2><Term id="part_number">{m.part_number()}</Term></h2>
	{#if p.pnum !== null}
		<p class="pnum mono">{p.pnum}</p>
		<p class="muted small">{m.part_number_permanent()}</p>
	{:else}
		<p>{@html rich(m.part_number_none())}</p>
		<form method="POST" action={act('number')} use:enhance={done}>
			{#if asking}
				<span class="ask">{m.part_number_confirm_text()}
					<button type="submit" class="primary" disabled={busy}>{m.part_number_issue()}</button>
					<button type="button" onclick={() => (asking = false)}>{m.cancel()}</button>
				</span>
			{:else}
				<button type="button" onclick={() => (asking = true)}>{m.part_number_issue_now()}</button>
			{/if}
		</form>
	{/if}
</section>

<form method="POST" action={act('save')} class="fields" use:enhance={done}>
	<section>
		<h2><Term id="status_part">{m.col_status()}</Term></h2>
		<select name="status" value={p.status} aria-label={m.col_status()}>
			{#each PART_STATUSES as s (s)}<option value={s}>{partStatus(s)}</option>{/each}
		</select>
		<span class="muted small">{m.part_status_hint()}</span>
	</section>

	<section>
		<h2>{m.part_stock()} <span class="muted small">{m.part_stock_unit({ unit: data.unit ? `${data.unit.name}, ${data.unit.code}` : f.unitCode })}</span></h2>
		<p class="muted small">{m.part_stock_hint()}</p>
		<div class="grid">
			<label>{m.part_min_level()} <input name="minLevel" value={qty(p.minLevel)} inputmode="decimal" /></label>
			<label>{m.part_target_level()} <input name="targetLevel" value={qty(p.targetLevel)} inputmode="decimal" /></label>
			<label>{m.part_min_buy()} <input name="minBuy" value={qty(p.minBuy)} inputmode="decimal" /></label>
		</div>
	</section>

	<section>
		<h2><Term id="tracking">{m.part_tracking_shelf()}</Term></h2>
		<div class="grid">
			<label>{m.part_tracking()}
				<select name="tracking" value={p.tracking}>
					{#each TRACKINGS as t (t)}<option value={t}>{tracking(t)}</option>{/each}
				</select>
			</label>
			<label>{m.part_shelf_life()} <input name="shelfLifeDays" value={p.shelfLifeDays ?? ''} inputmode="numeric" /></label>
		</div>
	</section>

	<section>
		<h2>{m.part_physical()}</h2>
		<div class="grid">
			<label>{m.part_weight()} <input name="weight" value={p.weight ?? ''} inputmode="numeric" /></label>
			<label>{m.part_length()} <input name="length" value={p.length ?? ''} inputmode="numeric" /></label>
			<label>{m.part_width()} <input name="width" value={p.width ?? ''} inputmode="numeric" /></label>
			<label>{m.part_height()} <input name="height" value={p.height ?? ''} inputmode="numeric" /></label>
			<label>{m.part_stack()} <input name="stackFactor" value={p.stackFactor ?? ''} inputmode="numeric" /></label>
		</div>
	</section>

	<section>
		<h2>{m.col_comment()}</h2>
		<textarea name="comment" rows="2">{p.comment ?? ''}</textarea>
	</section>

	<div class="save">
		<button type="submit" class="primary" disabled={busy}>{m.part_save()}</button>
		{#if form && 'saved' in form && form.saved}<span class="muted" role="status">{m.part_saved()}</span>{/if}
		{#if form?.error}<span class="error" role="alert">{@html rich(form.error)}</span>{/if}
	</div>
</form>

<style>
	h1 { margin-bottom: 0.1rem; }
	.desc { margin: 0; font-size: 1.05rem; }
	.facts { margin: 0.25rem 0 0.75rem; font-size: 0.9rem; }
	section { margin-top: 1rem; }
	h2 { font-size: 1.05rem; margin: 0 0 0.4rem; }
	table.values { width: auto; }
	.pnum { font-size: 1.6rem; margin: 0; }
	.ask { display: inline-flex; flex-wrap: wrap; gap: 0.4rem; align-items: center; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: 0.6rem; max-width: 60rem; }
	.grid label { display: flex; flex-direction: column; gap: 0.2rem; font-size: 0.9rem; }
	textarea { width: 100%; max-width: 60rem; box-sizing: border-box; }
	.save { display: flex; gap: 0.75rem; align-items: center; margin-top: 1rem; }
</style>

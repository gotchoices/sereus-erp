<script lang="ts">
	/** PartList (design/generated/web/screens/PartList.md). */
	import type { ActionData, PageData } from './$types';
	import ApprovePart from '$lib/components/ApprovePart.svelte';
	import Partname from '$lib/components/Partname.svelte';
	import Term from '$lib/components/Term.svelte';
	import { m, num, rich } from '$lib/i18n';
	import { familyHref, partHref } from '$lib/links';
	import { PART_STATUSES, partStatus, tracking } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const keep = $derived(data.keep);
	let approving = $state(false);
	$effect(() => {
		if (form?.approveError) approving = true;
	});

	let filters: HTMLFormElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const apply = () => filters?.requestSubmit();
	const applySoon = () => {
		clearTimeout(timer);
		timer = setTimeout(apply, 250);
	};
	const filtered = $derived(data.filter.text !== '' || data.filter.familyBase !== '' || data.filter.status !== '');
</script>

<svelte:head><title>{m.parts_title()} · WyattERP</title></svelte:head>

<div class="head">
	<h1><Term id="part">{m.parts_title()}</Term></h1>
	{#if data.total > 0}<button class="primary" onclick={() => (approving = true)} disabled={!!data.error || data.approvable.length === 0}>{m.approve_button()}</button>{/if}
</div>

{#if data.error}
	<p class="error" role="alert">{@html rich(data.error)}</p>
{:else if data.total === 0}
	<div class="empty">
		<p class="lead">{@html rich(m.parts_empty())}</p>
		{#if data.approvable.length}
			<button class="primary" onclick={() => (approving = true)}>{m.parts_empty_approve()}</button>
		{:else}
			<p>{@html rich(m.parts_empty_release())}</p>
		{/if}
	</div>
{:else}
	<p class="intro muted">{@html rich(m.parts_intro())}</p>
	<form method="GET" class="filters" bind:this={filters} data-sveltekit-keepfocus data-sveltekit-replacestate>
		{#if data.status.variant}<input type="hidden" name="variant" value={data.status.variant} />{/if}
		<input type="search" name="q" value={data.filter.text} placeholder={m.parts_filter_text()} aria-label={m.parts_filter_text()} oninput={applySoon} />
		<select name="family" aria-label={m.col_family()} onchange={apply}>
			<option value="">{m.parts_all_families()}</option>
			{#each data.families as f (f.base)}<option value={f.base} selected={f.base === data.filter.familyBase}>{f.base}</option>{/each}
		</select>
		<select name="status" aria-label={m.col_status()} onchange={apply}>
			<option value="">{m.families_any_status()}</option>
			{#each PART_STATUSES as s (s)}<option value={s} selected={s === data.filter.status}>{partStatus(s)}</option>{/each}
		</select>
		<noscript><button type="submit">{m.filter()}</button></noscript>
	</form>

	{#if data.parts.length === 0}
		<p>{m.parts_none_match()} <a href={keep ? `?${keep}` : '?'}>{m.clear_filters()}</a></p>
	{:else}
		<table>
			<thead>
				<tr>
					<th><Term id="partname" /></th><th><Term id="part_number" /></th><th>{m.col_family()}</th>
					<th><Term id="status_part">{m.col_status()}</Term></th><th><Term id="tracking" /></th>
				</tr>
			</thead>
			<tbody>
				{#each data.parts as p (p.id)}
					<tr>
						<td><Partname partname={p.partname} params={p.params} parameters={data.params[p.familyId]} href={partHref(p.id, keep)} /></td>
						<td class="mono">{#if p.pnum !== null}{p.pnum}{:else}<span class="muted">{m.part_no_number()}</span>{/if}</td>
						<td><a class="mono" href={familyHref(p.base, keep)}>{p.base}</a> <span class="muted small">{p.familyDescription}</span></td>
						<td>{partStatus(p.status)}</td>
						<td>{p.tracking === 'none' ? '' : tracking(p.tracking)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="muted count">{filtered ? m.parts_count_filtered({ shown: num(data.parts.length), total: num(data.total) }) : m.parts_count({ total: num(data.total), n: data.total })}</p>
	{/if}
{/if}

<ApprovePart
	families={data.approvable}
	action={`?/approve${keep ? `&${keep}` : ''}`}
	{keep}
	bind:open={approving}
	error={form?.approveError ?? null}
	existing={form?.existing ?? null}
	values={form?.values ?? null}
	returnedBase={form?.base ?? null}
/>

<style>
	.head { display: flex; align-items: center; justify-content: space-between; }
	.intro { margin: -0.4rem 0 0.75rem; max-width: 50rem; }
	.filters { display: flex; gap: 0.5rem; margin-bottom: 0.75rem; }
	.filters input[type='search'] { flex: 1; max-width: 24rem; }
	.empty { padding: 1rem 0; max-width: 44rem; line-height: 1.5; }
	.lead { font-size: 1.05rem; }
	.count { font-size: 0.85rem; }
</style>

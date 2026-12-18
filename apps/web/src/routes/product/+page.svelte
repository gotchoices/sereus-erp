<script lang="ts">
	/** FamilyList (design/generated/web/screens/FamilyList.md). */
	import type { ActionData, PageData } from './$types';
	import type { Family } from '@wyatt/core/catalog';
	import NewFamily from '$lib/components/NewFamily.svelte';
	import Term from '$lib/components/Term.svelte';
	import { m, num, rich } from '$lib/i18n';
	import { familyHref, referenceHref } from '$lib/links';
	import { FAMILY_STATUSES, familyStatus } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let creating = $state(false);
	$effect(() => {
		if (form?.error || data.openNew) creating = true;
	});

	const keep = $derived(data.keep);
	const action = $derived(`?/create${keep ? `&${keep}` : ''}`);
	const className = (prefix: string) => data.classes.find((c) => c.prefix === prefix)?.name ?? prefix;
	const filtered = $derived(data.filter.text !== '' || data.filter.classPrefix !== '' || data.filter.status !== 'active' || data.filter.unitCode !== '');
	const canStart = $derived(data.classes.length > 0 && data.units.length > 0);

	// Filters apply as they change: selects at once, the search box after a pause.
	let filters: HTMLFormElement | undefined = $state();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const apply = () => filters?.requestSubmit();
	const applySoon = () => {
		clearTimeout(timer);
		timer = setTimeout(apply, 250);
	};

	function versionState(f: Family): string {
		if (f.currentVer === null) return f.draftVer === null ? m.families_no_versions() : m.families_draft_never_released({ ver: f.draftVer });
		return f.draftVer === null ? m.families_current({ ver: f.currentVer }) : m.families_current_and_draft({ ver: f.currentVer, draft: f.draftVer });
	}
</script>

<svelte:head><title>{m.families_title()} · WyattERP</title></svelte:head>

<div class="head">
	<h1><Term id="family">{m.families_title()}</Term></h1>
	{#if data.total > 0}<button class="primary" onclick={() => (creating = true)} disabled={!!data.error || !canStart}>{m.families_new()}</button>{/if}
</div>

{#if data.error}
	<p class="error" role="alert">{@html rich(data.error)}</p>
{:else if data.total === 0}
	<div class="empty">
		<p class="lead">{@html rich(m.families_empty_lead())}</p>
		{#if !canStart}
			<p>{@html rich(m.families_empty_setup())}</p>
			<p class="ways"><a class="button primary" href={referenceHref(keep)}>{m.families_empty_setup_go()}</a> <a class="button" href="/guide">{m.families_empty_guide()}</a></p>
		{:else}
			<p class="ways">
				<button class="primary" onclick={() => (creating = true)}>{m.families_empty_start()}</button>
				<a class="button" href="/guide">{m.families_empty_guide()}</a>
			</p>
			<p class="muted">{@html rich(m.families_empty_guide_why())}</p>
		{/if}
	</div>
{:else}
	<p class="intro muted">{@html rich(m.families_intro())}</p>
	<form method="GET" class="filters" bind:this={filters} data-sveltekit-keepfocus data-sveltekit-replacestate>
		{#if data.status.variant}<input type="hidden" name="variant" value={data.status.variant} />{/if}
		{#if data.filter.unitCode}<input type="hidden" name="unit" value={data.filter.unitCode} />{/if}
		<input type="search" name="q" value={data.filter.text} placeholder={m.families_filter_text()} aria-label={m.families_filter_text()} oninput={applySoon} />
		<select name="class" aria-label={m.col_class()} onchange={apply}>
			<option value="">{m.families_all_classes()}</option>
			{#each data.classes as c (c.prefix)}
				<option value={c.prefix} selected={c.prefix === data.filter.classPrefix}>{c.prefix}: {c.name}</option>
			{/each}
		</select>
		<select name="status" aria-label={m.col_status()} onchange={apply}>
			{#each FAMILY_STATUSES as s (s)}<option value={s} selected={s === data.filter.status}>{familyStatus(s)}</option>{/each}
			<option value="all" selected={data.filter.status === 'all'}>{m.families_any_status()}</option>
		</select>
		<noscript><button type="submit">{m.filter()}</button></noscript>
		{#if data.filter.unitCode}<span class="chip-filter">{m.families_in_unit({ unit: data.filter.unitCode })} <a href={keep ? `?${keep}` : '?'}>{m.clear_filters()}</a></span>{/if}
	</form>

	{#if data.families.length === 0}
		<p>{m.families_none_match()} <a href={keep ? `?${keep}` : '?'}>{m.clear_filters()}</a></p>
	{:else}
		<table>
			<thead>
				<tr>
					<th><Term id="family_name">{m.col_family()}</Term></th>
					<th>{m.col_description()}</th>
					<th><Term id="class">{m.col_class()}</Term></th>
					<th><Term id="unit">{m.col_unit()}</Term></th>
					<th><Term id="version">{m.col_versions()}</Term></th>
					<th class="num"><Term id="part">{m.col_parts()}</Term></th>
					<th><Term id="status_family">{m.col_status()}</Term></th>
				</tr>
			</thead>
			<tbody>
				{#each data.families as f (f.id)}
					<tr>
						<td class="mono"><a href={familyHref(f.base, keep)}>{f.base}</a></td>
						<td>{f.description}</td>
						<td>{className(f.classPrefix)}</td>
						<td class="mono">{f.unitCode}</td>
						<td class:draft={f.currentVer === null}>{versionState(f)}</td>
						<td class="num">{data.partCounts[f.id] ? num(data.partCounts[f.id]) : ''}</td>
						<td>{familyStatus(f.status)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="muted count">{filtered ? m.families_count_filtered({ shown: num(data.families.length), total: num(data.total) }) : m.families_count({ total: num(data.total), n: data.total })}</p>
	{/if}
{/if}

<NewFamily
	classes={data.classes}
	units={data.units}
	{action}
	{keep}
	error={form?.error ?? null}
	values={form?.values ?? null}
	bind:open={creating}
/>

<style>
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.intro {
		margin: -0.4rem 0 0.75rem;
		max-width: 50rem;
	}
	.filters {
		display: flex;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}
	.filters input[type='search'] {
		flex: 1;
		max-width: 24rem;
	}
	td.draft {
		color: var(--draft);
	}
	.chip-filter {
		align-self: center;
		font-size: 0.9rem;
	}
	.num {
		text-align: right;
	}
	.empty {
		padding: 1rem 0;
		max-width: 44rem;
		line-height: 1.5;
	}
	.lead {
		font-size: 1.05rem;
	}
	.ways {
		display: flex;
		gap: 0.75rem;
		align-items: center;
	}
	.count {
		font-size: 0.85rem;
	}
</style>

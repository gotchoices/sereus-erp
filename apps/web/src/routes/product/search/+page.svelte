<script lang="ts">
	/** Search (design/generated/web/screens/Search.md). */
	import type { PageData } from './$types';
	import Partname from '$lib/components/Partname.svelte';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { familyHref, partHref } from '$lib/links';
	import { familyStatus, partStatus } from '$lib/words';

	let { data }: { data: PageData } = $props();
	const keep = $derived(data.keep);
</script>

<svelte:head><title>{data.q ? m.search_title({ q: data.q }) : m.search_title_empty()} · WyattERP</title></svelte:head>

<h1>{data.q ? m.search_title({ q: data.q }) : m.search_title_empty()}</h1>

{#if !data.q}
	<p class="muted">{@html rich(m.search_hint())}</p>
{:else if data.error}
	<p class="error" role="alert">{@html rich(data.error)}</p>
{:else}
	{#if data.configuration}
		<p class="note">
			{#if data.configuration.ok}
				{@html rich(m.search_configuration_not_part({ partname: data.configuration.text, base: data.configuration.base }))}
				<a href={`${familyHref(data.configuration.base, keep)}#parts`}>{m.search_configuration_approve()}</a>
			{:else}
				{@html rich(m.search_configuration_invalid({ base: data.configuration.base }))} {data.configuration.text}
				<a href={familyHref(data.configuration.base, keep)}>{m.search_open_family({ base: data.configuration.base })}</a>
			{/if}
		</p>
	{/if}

	{#if data.families.length === 0 && data.parts.length === 0}
		<p>{m.search_nothing({ q: data.q })}</p>
		<p class="muted">{@html rich(m.search_hint())}</p>
	{/if}

	{#if data.families.length}
		<section>
			<h2><Term id="family">{m.search_families()}</Term></h2>
			<table>
				<thead><tr><th>{m.col_family()}</th><th>{m.col_description()}</th><th>{m.col_status()}</th></tr></thead>
				<tbody>
					{#each data.families as f (f.id)}
						<tr><td class="mono"><a href={familyHref(f.base, keep)}>{f.base}</a></td><td>{f.description}</td><td>{familyStatus(f.status)}</td></tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}

	{#if data.parts.length}
		<section>
			<h2><Term id="part">{m.search_parts()}</Term></h2>
			<table>
				<thead><tr><th><Term id="partname" /></th><th><Term id="part_number" /></th><th>{m.col_status()}</th></tr></thead>
				<tbody>
					{#each data.parts as p (p.id)}
						<tr>
							<td><Partname partname={p.partname} params={p.params} parameters={data.params[p.familyId]} href={partHref(p.id, keep)} /></td>
							<td class="mono">{#if p.pnum !== null}{p.pnum}{:else}<span class="muted">{m.part_no_number()}</span>{/if}</td>
							<td>{partStatus(p.status)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</section>
	{/if}
	{#if data.more}<p class="muted">{m.search_more()}</p>{/if}
{/if}

<style>
	section { margin-top: 1rem; }
	h2 { font-size: 1.05rem; margin: 0 0 0.4rem; }
	.note { padding: 0.45rem 0.75rem; border-left: 3px solid var(--accent); background: var(--note-bg); }
</style>

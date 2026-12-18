<script lang="ts">
	/** VersionView (design/generated/web/screens/VersionView.md): one released version, read-only. */
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import type { ActionData, PageData } from './$types';
	import Crumbs from '$lib/components/Crumbs.svelte';
	import Definition from '$lib/components/Definition.svelte';
	import Revise from '$lib/components/Revise.svelte';
	import Term from '$lib/components/Term.svelte';
	import { day, dayTime, m, rich } from '$lib/i18n';
	import { draftHref, familiesHref, familyHref, versionHref } from '$lib/links';
	import { versionState } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const f = $derived(data.family);
	const v = $derived(data.version);
	const keep = $derived(data.keep);
	const isCurrent = $derived(f.currentVer === v.ver);
	const atLatest = $derived(v.asOfMinor === v.latestMinor);
	const who = (peer: string | null) => (peer ? (data.names[peer] ?? m.version_unnamed_machine()) : '');
	let revising = $state(false);
</script>

<svelte:head><title>{f.base}.{v.ver} · WyattERP</title></svelte:head>

<Crumbs trail={[{ label: m.families_title(), href: familiesHref(keep) }, { label: f.base, href: familyHref(f.base, keep), mono: true }, { label: m.version_crumb({ ver: v.ver }) }]} />

<header>
	<h1>
		<span class="mono">{f.base}.{v.ver}{v.asOfMinor > 0 ? `.${v.asOfMinor}` : ''}</span>
		<span class="state"><Term id="version">{versionState(v.state)}{isCurrent ? `, ${m.family_current()}` : ''}</Term></span>
	</h1>
	<p class="desc">{f.description}</p>
	<p class="facts muted">
		<span title={dayTime(v.releasedAt)}>{m.version_released_by({ day: day(v.releasedAt), who: who(v.releasedBy) })}</span>
		{#if v.ver > 1}
			· <Term id="interchangeable">{v.interchangeable ? m.version_interchangeable({ prev: v.ver - 1 }) : m.version_not_interchangeable({ prev: v.ver - 1 })}</Term>
		{/if}
	</p>
	{#if v.changeSummary}<p class="summary"><Term id="change_summary">{m.col_change_summary()}</Term>: {v.changeSummary}</p>{/if}
	{#if v.compatNotes}<p class="muted">{m.version_compat({ notes: v.compatNotes })}</p>{/if}
</header>

{#if !isCurrent && f.currentVer !== null}
	<p class="note">{@html rich(m.version_not_current({ ver: v.ver, current: f.currentVer }))} <a href={versionHref(f.base, f.currentVer, keep)}>{m.version_open_current({ ver: f.currentVer })}</a></p>
{/if}

{#if v.state !== 'retired'}
	<div class="choices">
		<p class="lead">{m.version_frozen()}</p>
		<form method="POST" class="choice" use:enhance>
			<strong>{m.version_change_built()}</strong>
			<span class="muted">{@html rich(m.version_change_built_text({ ver: (f.draftVer ?? (f.currentVer ?? v.ver) + 1), current: f.currentVer ?? v.ver }))}</span>
			{#if f.draftVer !== null}
				<a class="button" href={draftHref(f.base, keep)}>{m.family_edit_draft({ ver: f.draftVer })}</a>
			{:else}
				<button type="submit" formaction={`?/startDraft${keep ? `&${keep}` : ''}`}>{m.family_start_draft({ ver: (f.currentVer ?? v.ver) + 1 })}</button>
			{/if}
		</form>
		<div class="choice">
			<strong><Term id="minor_revision">{m.version_correct_docs()}</Term></strong>
			<span class="muted">{m.version_correct_docs_text()}</span>
			{#if atLatest}
				<button type="button" onclick={() => (revising = true)}>{m.version_revise()}</button>
			{:else}
				<span class="muted small">{m.version_revise_latest()}</span>
			{/if}
		</div>
	</div>
	{#if form?.error}<p class="error" role="alert">{@html rich(form.error)}</p>{/if}
{/if}

{#if v.minorRevisions.length}
	<section>
		<h2><Term id="minor_revision">{m.version_minor_revisions()}</Term></h2>
		<label class="asof">{m.version_as_of()}
			<select value={v.asOfMinor} onchange={(e) => goto(versionHref(f.base, v.ver, keep, Number(e.currentTarget.value)), { keepFocus: true })}>
				<option value={0}>{m.version_as_released()}</option>
				{#each v.minorRevisions as r (r.minor)}<option value={r.minor}>.{r.minor} {day(r.at)}: {r.summary}</option>{/each}
			</select>
		</label>
		<table>
			<thead><tr><th>{m.version_revision()}</th><th>{m.version_date()}</th><th>{m.version_by()}</th><th>{m.version_summary()}</th></tr></thead>
			<tbody>
				{#each v.minorRevisions as r (r.minor)}
					<tr class:shown={r.minor === v.asOfMinor}>
						<td class="mono"><a href={versionHref(f.base, v.ver, keep, r.minor)}>.{r.minor}</a></td>
						<td>{day(r.at)}</td><td>{who(r.by)}</td><td>{r.summary}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{/if}

<section>
	<h2>{m.version_definition()}</h2>
	<Definition {v} base={f.base} {keep} operations={data.operations} components={data.components} />
</section>

<Revise {v} action={`?/revise${keep ? `&${keep}` : ''}`} bind:open={revising} />

<style>
	h1 { margin-bottom: 0.1rem; }
	.state { font-size: 1rem; font-weight: 400; color: var(--text-2); margin-left: 0.5rem; }
	.desc { margin: 0; font-size: 1.05rem; }
	.facts { margin: 0.15rem 0; font-size: 0.9rem; }
	.summary { margin: 0.25rem 0; }
	.note { padding: 0.45rem 0.75rem; border-left: 3px solid var(--draft); background: var(--draft-bg); }
	.choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(20rem, 1fr)); gap: 0.5rem 1rem; margin: 0.75rem 0; }
	.choices .lead { grid-column: 1 / -1; margin: 0; }
	.choice { display: flex; flex-direction: column; align-items: flex-start; gap: 0.3rem; padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: 6px; font-size: 0.9rem; }
	section { margin-top: 1.25rem; }
	h2 { font-size: 1.1rem; margin: 0 0 0.4rem; }
	.asof { display: inline-flex; gap: 0.4rem; align-items: center; margin-bottom: 0.4rem; font-size: 0.9rem; }
	tr.shown td { background: var(--highlight); }
</style>

<script lang="ts">
	/**
	 * FamilyDetail (design/generated/web/screens/FamilyDetail.md): one family as it is now, its
	 * progress and next step, its current definition, its parts, where it is used, its versions.
	 */
	import { enhance } from '$app/forms';
	import type { ActionData, PageData } from './$types';
	import ConfirmButton from '$lib/components/ConfirmButton.svelte';
	import ApprovePart from '$lib/components/ApprovePart.svelte';
	import EditFamily from '$lib/components/EditFamily.svelte';
	import Crumbs from '$lib/components/Crumbs.svelte';
	import Definition from '$lib/components/Definition.svelte';
	import NextStep from '$lib/components/NextStep.svelte';
	import Partname from '$lib/components/Partname.svelte';
	import Term from '$lib/components/Term.svelte';
	import { day, m, num, rich } from '$lib/i18n';
	import { draftHref, familiesHref, familyHref, partHref, versionHref } from '$lib/links';
	import { classKind, familyStatus, partStatus, versionState } from '$lib/words';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const f = $derived(data.family);
	const def = $derived(data.definition);
	const keep = $derived(data.keep);
	const act = (name: string) => `?/${name}${keep ? `&${keep}` : ''}`;
	const isPackage = $derived(data.cls?.kind === 'package');
	const approvable = $derived(f.currentVer !== null && f.status !== 'obsolete' && !isPackage);
	let approving = $state(false);
	let editing = $state(false);
	$effect(() => {
		if (form && 'editError' in form && form.editError) editing = true;
	});
	$effect(() => {
		if (form && 'approveError' in form && form.approveError) approving = true;
	});

	// Where the family stands, and what comes next (global/ui.md, "Saying what comes next").
	const defined = $derived(!!def && (def.parameters.length > 0 || def.lines.length > 0 || def.processes.length > 0 || !!def.spec));
	const released = $derived(f.currentVer !== null);
	const next = $derived.by(() => {
		if (f.currentVer === null && f.draftVer === null) return 'start';
		if (f.currentVer === null) return defined ? 'release' : 'define';
		if (f.draftVer !== null) return 'drafting';
		if (approvable && data.parts.length === 0) return 'approve';
		return null;
	});
</script>

<svelte:head><title>{f.base} · WyattERP</title></svelte:head>

<Crumbs trail={[{ label: m.families_title(), href: familiesHref(keep) }, { label: f.base, mono: true }]} />

<header>
	<h1 class="mono">{f.base}</h1>
	<p class="desc">{f.description}</p>
	<p class="facts muted">
		<Term id="class">{m.col_class()}</Term>: <code>{f.classPrefix}</code> {data.cls ? `${data.cls.name} (${classKind(data.cls.kind)})` : ''} ·
		<Term id="unit">{m.col_unit()}</Term>: <code>{f.unitCode}</code>{data.unit ? ` (${data.unit.name})` : ''} ·
		<Term id="status_family">{m.col_status()}</Term>: {familyStatus(f.status)}{f.versionStrict ? ` · ${m.family_version_strict()}` : ''}
	</p>
</header>

<ol class="progress" aria-label={m.family_progress()}>
	<li class:done={defined}>{m.family_progress_defined()}</li>
	<li class:done={released}>{released ? m.family_progress_released_ver({ ver: f.currentVer ?? 0 }) : m.family_progress_released()}</li>
	{#if !isPackage}<li class:done={data.parts.length > 0}>{m.family_progress_parts({ n: data.parts.length, count: num(data.parts.length) })}</li>{/if}
</ol>

<form method="POST" use:enhance>
	{#if next === 'start'}
		<NextStep text={m.family_next_start()}><button type="submit" formaction={act('startDraft')} class="primary">{m.family_start_draft({ ver: 1 })}</button></NextStep>
	{:else if next === 'define'}
		<NextStep text={m.family_next_define()}><a class="button primary" href={draftHref(f.base, keep)}>{m.family_open_draft()}</a></NextStep>
	{:else if next === 'release'}
		<NextStep text={m.family_next_release()}><a class="button primary" href={draftHref(f.base, keep)}>{m.family_open_draft()}</a></NextStep>
	{:else if next === 'drafting'}
		<NextStep text={m.family_next_drafting({ draft: f.draftVer ?? 0, current: f.currentVer ?? 0 })}><a class="button primary" href={draftHref(f.base, keep)}>{m.family_edit_draft({ ver: f.draftVer ?? 0 })}</a></NextStep>
	{:else if next === 'approve'}
		<NextStep text={m.family_next_approve()}><button type="button" class="primary" onclick={() => (approving = true)}>{m.approve_button()}</button></NextStep>
	{/if}

	<div class="actions">
		<button type="button" onclick={() => (editing = true)}>{m.edit_family_button()}</button>
		{#if f.draftVer !== null && next !== 'define' && next !== 'release' && next !== 'drafting'}
			<a class="button" href={draftHref(f.base, keep)}>{m.family_edit_draft({ ver: f.draftVer })}</a>
		{:else if f.draftVer === null && f.currentVer !== null}
			<button type="submit" formaction={act('startDraft')} title={m.family_start_draft_why({ ver: f.currentVer + 1, current: f.currentVer })}>{m.family_start_draft({ ver: f.currentVer + 1 })}</button>
		{/if}
		{#if f.draftVer !== null}
			<ConfirmButton label={m.family_discard_draft()} confirm={m.family_discard_confirm({ ver: f.draftVer })} warning={m.family_discard_warning()} formaction={act('discardDraft')} />
		{/if}
		{#if f.currentVer === null}
			<ConfirmButton label={m.family_delete()} confirm={m.family_delete_confirm({ base: f.base })} warning={m.family_delete_warning()} formaction={act('remove')} />
		{/if}
	</div>
</form>
{#if form?.error}<p class="error" role="alert">{@html rich(form.error)}</p>{/if}
{#if form && 'done' in form && form.done}<p class="muted" role="status">{form.done}</p>{/if}

<section id="definition">
	{#if def}
		<h2>
			{#if f.currentVer !== null}
				{m.family_definition_current({ ver: f.currentVer })}
				<a class="small" href={versionHref(f.base, f.currentVer, keep)}>{m.family_version_page()}</a>
			{:else}
				<span class="draft-mark"><Term id="draft">{m.family_definition_draft({ ver: def.ver })}</Term></span>
			{/if}
		</h2>
		<Definition v={def} base={f.base} {keep} operations={data.operations} components={data.components} />
	{/if}
</section>

{#if !isPackage}
	<section id="parts">
		<div class="section-head">
			<h2><Term id="part">{m.col_parts()}</Term></h2>
			{#if approvable && data.parts.length > 0}<button type="button" onclick={() => (approving = true)}>{m.approve_button()}</button>{/if}
		</div>
		{#if data.parts.length === 0}
			<p class="muted">{@html rich(released ? m.family_parts_none() : m.family_parts_none_unreleased())}</p>
		{:else}
			<table>
				<thead><tr><th><Term id="partname" /></th><th><Term id="part_number" /></th><th><Term id="status_part">{m.col_status()}</Term></th></tr></thead>
				<tbody>
					{#each data.parts as p (p.id)}
						<tr>
							<td><Partname partname={p.partname} params={p.params} parameters={def?.parameters} href={partHref(p.id, keep)} /></td>
							<td class="mono">{#if p.pnum !== null}{p.pnum}{:else}<span class="muted">{m.part_no_number()}</span>{/if}</td>
							<td>{partStatus(p.status)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}
	</section>
{:else}
	<p class="muted"><Term id="package">{m.family_package_heading()}</Term>: {m.family_package_note()}</p>
{/if}

<section id="used-in">
	{#if data.usedIn.length === 0}
		<p class="muted"><Term id="used_in">{m.family_used_in()}</Term>: {m.family_used_in_none()}</p>
	{:else}
		<h2><Term id="used_in">{m.family_used_in()}</Term></h2>
		<table>
			<thead><tr><th>{m.col_family()}</th><th>{m.col_description()}</th><th>{m.col_versions()}</th><th>{m.col_qty_per()}</th></tr></thead>
			<tbody>
				{#each data.usedIn as u (u.base)}
					<tr>
						<td class="mono"><a href={familyHref(u.base, keep)}>{u.base}</a></td>
						<td>{u.description}</td>
						<td>{u.vers.map((v) => `v${v}`).join(', ')}</td>
						<td><code>{u.qty}</code></td>
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
</section>

{#if data.versions.length}
	<section id="versions">
		<h2><Term id="version">{m.family_versions()}</Term></h2>
		<table>
			<thead><tr><th>{m.col_version()}</th><th>{m.col_state()}</th><th>{m.col_released()}</th><th><Term id="change_summary">{m.col_change_summary()}</Term></th><th><Term id="minor_revision">{m.col_minor()}</Term></th></tr></thead>
			<tbody>
				{#each data.versions as v (v.ver)}
					<tr class:draft-row={v.state === 'draft'}>
						<td class="mono">
							{#if v.state === 'draft'}<a href={draftHref(f.base, keep)}>v{v.ver}</a>{:else}<a href={versionHref(f.base, v.ver, keep)}>v{v.ver}</a>{/if}
						</td>
						<td>{versionState(v.state)}{v.ver === f.currentVer ? ` (${m.family_current()})` : ''}</td>
						<td>{day(v.releasedAt)}</td>
						<td>{v.changeSummary ?? ''}</td>
						<td>{v.latestMinor > 0 ? `.${v.latestMinor}` : ''}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>
{/if}

<EditFamily family={f} units={data.units} action={act('update')} error={form && 'editError' in form ? (form.editError ?? null) : null} bind:open={editing} />

<ApprovePart
	families={[]}
	fixedBase={f.base}
	action={act('approve')}
	{keep}
	bind:open={approving}
	error={form && 'approveError' in form ? (form.approveError ?? null) : null}
	existing={form && 'existing' in form ? (form.existing ?? null) : null}
	values={form && 'values' in form ? (form.values ?? null) : null}
/>

<style>
	header h1 {
		margin-bottom: 0.1rem;
	}
	.desc {
		margin: 0;
		font-size: 1.05rem;
	}
	.facts {
		margin: 0.25rem 0 0.5rem;
		font-size: 0.9rem;
	}
	.progress {
		display: flex;
		gap: 0.25rem;
		list-style: none;
		padding: 0;
		margin: 0.5rem 0;
		font-size: 0.85rem;
	}
	.progress li {
		padding: 0.1rem 0.6rem;
		border: 1px solid var(--border);
		border-radius: 999px;
		color: var(--text-2);
	}
	.progress li::before {
		content: '○ ';
	}
	.progress li.done {
		color: var(--text);
		border-color: var(--accent);
	}
	.progress li.done::before {
		content: '✓ ';
		color: var(--accent);
	}
	.actions {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin: 0.5rem 0;
	}
	section {
		margin-top: 1.25rem;
	}
	.section-head {
		display: flex;
		align-items: center;
		gap: 1rem;
	}
	.section-head h2 {
		margin: 0 0 0.4rem;
	}
	h2 {
		font-size: 1.1rem;
		margin: 0 0 0.4rem;
	}
	h2 .small {
		font-size: 0.8rem;
		font-weight: 400;
		margin-left: 0.5rem;
	}
	.draft-mark {
		color: var(--draft);
		background: var(--draft-bg);
		padding: 0.05rem 0.5rem;
		border-radius: 3px;
	}
	tr.draft-row td {
		color: var(--draft);
	}
</style>

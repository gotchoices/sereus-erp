<script lang="ts">
	/** DraftEditor (design/generated/web/screens/DraftEditor.md). */
	import { enhance } from '$app/forms';
	import { beforeNavigate, goto } from '$app/navigation';
	import { untrack } from 'svelte';
	import type { DraftDefinition, Version } from '@wyatt/core/catalog';
	import type { PageData } from './$types';
	import Crumbs from '$lib/components/Crumbs.svelte';
	import NextStep from '$lib/components/NextStep.svelte';
	import Term from '$lib/components/Term.svelte';
	import Parameters from '$lib/components/draft/Parameters.svelte';
	import Lines from '$lib/components/draft/Lines.svelte';
	import Routing from '$lib/components/draft/Routing.svelte';
	import Notes from '$lib/components/draft/Notes.svelte';
	import Documents from '$lib/components/draft/Documents.svelte';
	import Release from '$lib/components/Release.svelte';
	import { changes } from '$lib/diff';
	import { definitionOf, normalized } from '$lib/draft';
	import { m, rich, time } from '$lib/i18n';
	import { familiesHref, familyHref } from '$lib/links';
	import { explodeDefault } from '$lib/words';

	let { data }: { data: PageData } = $props();
	const f = $derived(data.family);
	const keep = $derived(data.keep);

	let def = $state<DraftDefinition>(untrack(() => definitionOf(data.draft)));
	let saved = $state(untrack(() => JSON.stringify(normalized(definitionOf(data.draft)))));
	// Another draft opened in this same page (a different family): start from its saved state.
	let shown = untrack(() => `${data.draft.familyId}.${data.draft.ver}`);
	$effect(() => {
		const key = `${data.draft.familyId}.${data.draft.ver}`;
		if (key === shown) return;
		shown = key;
		def = definitionOf(data.draft);
		saved = JSON.stringify(normalized(def));
		loaded = saved;
		newer = false;
		message = null;
	});
	const dirty = $derived(JSON.stringify(normalized(def)) !== saved);
	// The draft as last loaded from the server. When a newer one arrives (an agent or another
	// machine saved it; live pages, product-06 step 7), take it if nothing here is unsaved, and
	// otherwise say so and let the user choose.
	let loaded = untrack(() => saved);
	let newer = $state(false);
	$effect(() => {
		const incoming = JSON.stringify(normalized(definitionOf(data.draft)));
		if (incoming === untrack(() => loaded)) return;
		loaded = incoming;
		if (incoming === untrack(() => saved)) return;
		if (untrack(() => dirty)) newer = true;
		else {
			def = definitionOf(data.draft);
			saved = incoming;
		}
	});
	function takeNewer(): void {
		def = definitionOf(data.draft);
		saved = loaded;
		newer = false;
	}
	let message: { kind: 'ok' | 'error'; text: string } | null = $state(null);
	let busy = $state(false);
	let more = $state(false);
	let releasing = $state(false);
	const changeList = $derived(data.current ? changes(definitionOf(data.current), normalized(def)) : null);

	// What comes next on this draft (global/ui.md, "Saying what comes next"; story product-07).
	const next = $derived.by(() => {
		if (def.parameters.length === 0 && def.lines.length === 0) return m.draft_next_parameters();
		if (dirty) return m.draft_next_save();
		if (def.lines.length === 0 && def.processes.length === 0) return m.draft_next_lines();
		return m.draft_next_release({ ver: data.draft.ver });
	});

	// Leaving with unsaved changes: the browser's own prompt on reload or close; a navigation
	// inside the app is held, and a banner offers to leave anyway (no JS dialogs).
	let held: URL | null = $state(null);
	let leaving = false;
	beforeNavigate((nav) => {
		if (!dirty || leaving || nav.type === 'form' || nav.type === 'leave') return;
		nav.cancel();
		held = nav.to?.url ?? null;
	});
	function leaveAnyway(): void {
		if (!held) return;
		leaving = true;
		void goto(held);
	}
	$effect(() => {
		const onUnload = (e: BeforeUnloadEvent) => {
			if (dirty) e.preventDefault();
		};
		window.addEventListener('beforeunload', onUnload);
		return () => window.removeEventListener('beforeunload', onUnload);
	});

	const action = $derived(`?/save${keep ? `&${keep}` : ''}`);
</script>

<svelte:head><title>{m.draft_title({ base: f.base, ver: data.draft.ver })} · WyattERP</title></svelte:head>

<Crumbs trail={[{ label: m.families_title(), href: familiesHref(keep) }, { label: f.base, href: familyHref(f.base, keep), mono: true }, { label: m.draft_crumb({ ver: data.draft.ver }) }]} />

<form
	method="POST"
	{action}
	class="bar"
	use:enhance={({ formData }) => {
		busy = true;
		formData.set('definition', JSON.stringify(normalized(def)));
		return async ({ result }) => {
			busy = false;
			if (result.type === 'success' && result.data?.version) {
				def = definitionOf(result.data.version as Version);
				saved = JSON.stringify(normalized(def));
				loaded = saved;
				newer = false;
				message = { kind: 'ok', text: m.draft_saved({ time: time(String(result.data.saved)) }) };
			} else if (result.type === 'failure') {
				message = { kind: 'error', text: String(result.data?.error ?? m.draft_not_saved()) };
			} else if (result.type === 'error') {
				message = { kind: 'error', text: result.error?.message ?? m.draft_not_saved() };
			}
		};
	}}
>
	<h1><span class="mono">{f.base}</span> <span class="badge"><Term id="draft">{m.draft_badge({ ver: data.draft.ver })}</Term></span></h1>
	<span class="state">
		{#if message}<span class={message.kind === 'error' ? 'error' : 'muted'} role={message.kind === 'error' ? 'alert' : 'status'}>{@html rich(message.text)}</span>{/if}
		{#if dirty}<span class="dirty">{m.draft_unsaved()}</span>{/if}
	</span>
	<button type="submit" class="primary" disabled={busy || !dirty}>{busy ? m.draft_saving() : m.draft_save()}</button>
	<button type="button" onclick={() => (releasing = true)} disabled={dirty || busy} title={dirty ? m.draft_save_first() : m.draft_release_title()}>{m.draft_release()}</button>
</form>
<Release ver={data.draft.ver} action={`?/release${keep ? `&${keep}` : ''}`} compatNotes={def.compatNotes} {changeList} bind:open={releasing} />
{#if newer}
	<p class="held" role="alert">
		{m.draft_newer()}
		<button type="button" onclick={takeNewer}>{m.draft_newer_take()}</button>
		<button type="button" onclick={() => (newer = false)}>{m.draft_newer_keep()}</button>
	</p>
{/if}
{#if held && dirty}
	<p class="held" role="alert">
		{m.draft_held()}
		<button type="button" onclick={leaveAnyway}>{m.draft_leave()}</button>
		<button type="button" onclick={() => (held = null)}>{m.draft_stay()}</button>
	</p>
{/if}

<p class="desc">{f.description}</p>
<p class="about muted">
	{@html rich(f.currentVer === null ? m.draft_about_first() : m.draft_about_next({ current: f.currentVer, ver: data.draft.ver }))}
</p>
<NextStep text={next} />

<section>
	<h2><Term id="parameter">{m.def_parameters()}</Term></h2>
	<p class="explain">{@html rich(m.draft_params_explain())}</p>
	<Parameters bind:parameters={def.parameters} units={data.units} base={f.base} released={f.currentVer !== null} />
</section>

<section>
	<h2><Term id="bom_line">{m.def_lines()}</Term></h2>
	<p class="explain">{@html rich(m.draft_lines_explain())}</p>
	<Lines bind:lines={def.lines} processes={def.processes} components={data.components} {keep} unitCode={f.unitCode} vars={def.parameters.map((p) => p.var).filter(Boolean)} />
</section>

<section>
	<h2><Term id="routing">{m.def_routing()}</Term></h2>
	<p class="explain">{@html rich(m.draft_routing_explain())}</p>
	<Routing bind:processes={def.processes} operations={data.operations} {keep} />
</section>

{#if def.processes.length}
	<section>
		<h2><Term id="work_note">{m.draft_notes_title()}</Term></h2>
		<p class="explain">{@html rich(m.draft_notes_explain())}</p>
		<Notes bind:notes={def.notes} processes={def.processes} documents={def.documents} />
	</section>
{/if}

<section>
	<h2><Term id="spec">{m.def_spec()}</Term></h2>
	<textarea class="spec" rows="3" bind:value={def.spec} placeholder={m.draft_spec_placeholder()}></textarea>
</section>

<section>
	<h2>{m.def_documents()}</h2>
	<Documents bind:documents={def.documents} />
</section>

<section>
	<button type="button" class="link" onclick={() => (more = !more)} aria-expanded={more}>{more ? m.draft_less() : m.draft_more_options()}</button>
	{#if more}
		<div class="more">
			<p class="muted small">{m.draft_more_explain()}</p>
			<label>{m.def_explode()}
				<select bind:value={def.explodeDefault}>
					{#each ['none', 'to_part', 'one_level', 'full'] as const as e (e)}<option value={e}>{explodeDefault(e)}</option>{/each}
				</select>
			</label>
			<label>{m.draft_family_script()} <textarea class="mono" rows="3" bind:value={def.familyScript}></textarea></label>
			<label>{m.draft_price_formula()} <input class="mono wide" bind:value={def.priceFormula} /></label>
		</div>
	{/if}
</section>

<style>
	.bar {
		position: sticky; top: 0; z-index: 1; background: var(--bg);
		display: flex; align-items: center; gap: 1rem; padding: 0.25rem 0; border-bottom: 1px solid var(--border);
	}
	.bar h1 { margin: 0; flex: 1; display: flex; align-items: center; gap: 0.6rem; }
	.badge { font-size: 0.9rem; font-weight: 600; color: var(--draft); background: var(--draft-bg); padding: 0.1rem 0.5rem; border-radius: 3px; }
	.state { display: flex; gap: 0.75rem; font-size: 0.9rem; }
	.dirty { color: var(--accent); }
	.desc { margin: 0.4rem 0 0; font-size: 1.05rem; }
	.about { margin: 0.2rem 0 0; font-size: 0.9rem; }
	.held { background: var(--highlight); padding: 0.4rem 0.6rem; display: flex; gap: 0.6rem; align-items: center; }
	section { margin-top: 1.25rem; }
	h2 { font-size: 1.1rem; margin: 0 0 0.2rem; }
	.explain { margin: 0 0 0.5rem; font-size: 0.9rem; color: var(--text-2); max-width: 60rem; }
	.spec { width: 100%; box-sizing: border-box; }
	.more { display: grid; gap: 0.5rem; max-width: 40rem; margin-top: 0.5rem; }
	.more label { display: flex; flex-direction: column; gap: 0.2rem; }
	button.link { background: none; border: none; color: var(--accent); padding: 0; font-size: 0.9rem; }
</style>

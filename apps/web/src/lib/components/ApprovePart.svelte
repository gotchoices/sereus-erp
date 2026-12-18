<script lang="ts">
	/** ApprovePart dialog (design/generated/web/screens/PartList.md). */
	import { enhance } from '$app/forms';
	import { canonicalNumber, formatPartname, parsePartname } from '@wyatt/domain';
	import type { ParameterDef } from '@wyatt/core/catalog';
	import { partHref } from '$lib/links';
	import Partname from '$lib/components/Partname.svelte';
	import Term from '$lib/components/Term.svelte';
	import { m, num, rich } from '$lib/i18n';
	import { pattern } from '$lib/partname';

	let {
		families, fixedBase = null, action, keep = '', open = $bindable(false),
		error = null, existing = null, values = null, returnedBase = null,
	}: {
		families: { base: string; description: string }[];
		fixedBase?: string | null;
		action: string;
		keep?: string;
		open?: boolean;
		error?: string | null;
		existing?: string | null;
		values?: string[] | null;
		returnedBase?: string | null;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let base = $state('');
	let entered: string[] = $state([]);
	let params: ParameterDef[] = $state([]);
	let lookupError: string | null = $state(null);
	let pasted = $state('');
	let pasteError: string | null = $state(null);
	let busy = $state(false);

	async function load(b: string, keepValues: string[] | null = null): Promise<void> {
		base = b;
		params = [];
		lookupError = null;
		if (!b) return;
		const r = await fetch(`/product/api/params?base=${encodeURIComponent(b)}${keep ? `&${keep}` : ''}`);
		const body = await r.json();
		if (!body.ok) { lookupError = body.error; return; }
		params = body.parameters;
		entered = params.map((p, i) => keepValues?.[i] ?? '');
	}

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) {
			const b = returnedBase ?? fixedBase ?? base ?? '';
			void load(b, values);
			pasted = '';
			pasteError = null;
			dialog.showModal();
		}
		if (!open && dialog.open) dialog.close();
	});

	function usePartname(): void {
		pasteError = null;
		try {
			const p = parsePartname(pasted);
			if (p.kind !== 'config') { pasteError = m.approve_paste_pnum(); return; }
			if (fixedBase && p.base !== fixedBase) { pasteError = m.approve_paste_other({ base: fixedBase }); return; }
			void load(p.base, p.params);
		} catch {
			pasteError = m.approve_paste_bad();
		}
	}

	// The partname as it will be stored: blanks take the default, numbers in canonical form.
	const previewValues = $derived(entered.map((v, i) => {
		const value = v.trim() || params[i]?.defaultValue || '?';
		return params[i]?.type === 'num' ? (canonicalNumber(value) ?? value) : value;
	}));
	const preview = $derived(base && params.length === entered.length ? formatPartname(base, previewValues) : base);
	const range = (p: ParameterDef) =>
		p.min !== null && p.max !== null ? m.def_range({ min: num(p.min), max: num(p.max) }) : p.min !== null ? m.def_min({ min: num(p.min) }) : p.max !== null ? m.def_max({ max: num(p.max) }) : '';
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="approve-title">
	<form
		method="POST"
		{action}
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				busy = false;
				await update({ reset: false });
			};
		}}
	>
		<h2 id="approve-title"><Term id="approve_a_configuration">{fixedBase ? m.approve_title_of({ base: fixedBase }) : m.approve_button()}</Term></h2>
		<p class="intro">{@html rich(m.approve_intro())}</p>

		<label class="paste">{m.approve_paste_label()}
			<span class="row">
				<input class="mono" bind:value={pasted} placeholder={base && params.length ? pattern(base, params) : (base || "a:chan(1200,6,75)")} aria-label={m.approve_paste_label()} onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), usePartname())} />
				<button type="button" onclick={usePartname}>{m.approve_paste_use()}</button>
			</span>
		</label>
		{#if pasteError}<p class="error small">{@html rich(pasteError)}</p>{/if}

		{#if fixedBase}
			<input type="hidden" name="base" value={fixedBase} />
		{:else}
			<label>{m.col_family()}
				<select name="base" value={base} onchange={(e) => load(e.currentTarget.value)} required>
					<option value="">{m.draft_choose()}</option>
					{#each families as f (f.base)}<option value={f.base}>{f.base}: {f.description}</option>{/each}
				</select>
			</label>
		{/if}
		{#if lookupError}<p class="error small">{@html rich(lookupError)}</p>{/if}

		{#if params.length}
			<p class="or">{m.approve_or_values()}</p>
			<div class="values">
				{#each params as p, i (p.pos)}
					<label>
						<span><span class="mono">{p.var}</span> <span class="muted">{p.description}</span></span>
						{#if p.type === 'enum'}
							<select name="value" bind:value={entered[i]}>
								<option value="">{p.defaultValue ? m.approve_default({ value: p.defaultValue }) : m.draft_choose()}</option>
								{#each p.allowed as a (a.value)}<option value={a.value}>{a.value}: {a.description}</option>{/each}
							</select>
						{:else}
							<input name="value" class="mono" bind:value={entered[i]} placeholder={p.defaultValue ?? ''} />
							{#if p.type === 'num'}
								<span class="muted small">{p.unitCode ?? ''}{range(p) ? ` · ${range(p)}` : ''}{p.defaultValue ? ` · ${m.approve_default({ value: p.defaultValue })}` : ''}</span>
							{/if}
						{/if}
					</label>
				{/each}
			</div>
		{:else if base && !lookupError}
			<p class="muted small">{m.approve_no_params()}</p>
		{/if}

		{#if base}<p class="preview">{m.approve_becomes()} <Partname partname={preview} params={previewValues} parameters={params} /></p>{/if}
		{#if error}
			<p class="error" role="alert">{@html rich(error)}{#if existing}{' '}<a href={partHref(existing, keep)}>{m.approve_open_existing()}</a>{/if}</p>
		{/if}

		<div class="actions">
			<button type="button" onclick={() => (open = false)}>{m.cancel()}</button>
			<button type="submit" class="primary" disabled={busy || !base}>{busy ? m.approve_busy() : m.approve_submit()}</button>
		</div>
	</form>
</dialog>

<style>
	dialog { border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); width: 32rem; }
	h2 { margin: 0 0 0.25rem; font-size: 1.15rem; }
	label { display: flex; flex-direction: column; gap: 0.2rem; margin-bottom: 0.6rem; }
	.row { display: flex; gap: 0.4rem; }
	.row input { flex: 1; }
	.values { padding-top: 0.2rem; }
	.intro { margin: 0 0 0.75rem; font-size: 0.9rem; }
	.or { margin: 0.4rem 0 0.2rem; font-size: 0.9rem; color: var(--text-2); border-top: 1px solid var(--border); padding-top: 0.5rem; }
	.preview { margin: 0.5rem 0; }
	.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
</style>

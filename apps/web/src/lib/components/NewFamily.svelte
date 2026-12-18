<script lang="ts">
	/** NewFamily dialog (design/generated/web/screens/FamilyList.md): each field says what it is as it is filled in. */
	import { enhance } from '$app/forms';
	import type { Class, Unit } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { referenceHref } from '$lib/links';
	import { classKind } from '$lib/words';

	let {
		classes, units, action, keep = '', error = null, values = null, open = $bindable(false),
	}: {
		classes: Class[];
		units: Unit[];
		action: string;
		keep?: string;
		error?: string | null;
		values?: { base: string; unitCode: string; description: string } | null;
		open?: boolean;
	} = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let base = $state('');
	// A refused submit comes back with what was entered; keep showing it.
	$effect(() => {
		if (values) base = values.base;
	});
	let busy = $state(false);

	const prefix = $derived(base.includes(':') ? base.slice(0, base.indexOf(':')) : base.slice(0, 1));
	const cls = $derived(classes.find((c) => c.prefix === prefix));
	const shape = $derived(/^.:[A-Za-z0-9_]+$/.test(base));

	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="new-family-title">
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
		<h2 id="new-family-title">{m.new_family_title()}</h2>
		<p class="intro">{@html rich(m.new_family_intro())}</p>

		<div class="field">
			<span class="label"><label for="nf-base">{m.field_name()}</label><Term id="family_name" mark /></span>
			<input id="nf-base" name="base" class="mono" placeholder="a:chan" bind:value={base} required autocomplete="off" aria-describedby="nf-base-hint" />
			<p class="hint" id="nf-base-hint">
				{#if !prefix}
					{@html rich(m.new_family_name_hint())}
				{:else if cls}
					{@html rich(m.new_family_name_class({ prefix: cls.prefix, name: cls.name, kind: classKind(cls.kind) }))}
					{#if cls.kind === 'package'}{m.new_family_package()}{/if}
					{#if base.length > 2 && !shape}<span class="error">{m.rule_FamilyBaseFormat()}</span>{/if}
				{:else}
					<span class="error">{@html rich(m.new_family_unknown_class({ prefix }))}</span>
					{m.new_family_known_classes()}
					{#each classes as c, i (c.prefix)}{#if i > 0}{', '}{/if}<code>{c.prefix}</code>&nbsp;{c.name}{/each}.
					<a href={referenceHref(keep)}>{m.new_family_add_class()}</a>
				{/if}
			</p>
		</div>

		<div class="field">
			<span class="label"><label for="nf-unit">{m.field_unit()}</label><Term id="unit" mark /></span>
			<select id="nf-unit" name="unitCode" required aria-describedby="nf-unit-hint">
				{#each units as u (u.code)}
					<option value={u.code} selected={values?.unitCode === u.code}>{u.code}: {u.name}</option>
				{/each}
			</select>
			<p class="hint" id="nf-unit-hint">{@html rich(m.new_family_unit_hint())}</p>
		</div>

		<div class="field">
			<label for="nf-desc" class="label">{m.field_description()}</label>
			<input id="nf-desc" name="description" value={values?.description ?? ''} required aria-describedby="nf-desc-hint" />
			<p class="hint" id="nf-desc-hint">{m.new_family_description_hint()}</p>
		</div>

		{#if error}<p class="error" role="alert">{@html rich(error)}</p>{/if}

		<p class="hint">{@html rich(m.new_family_after())}</p>
		<div class="actions">
			<button type="button" onclick={() => (open = false)}>{m.cancel()}</button>
			<button type="submit" class="primary" disabled={busy}>{busy ? m.new_family_creating() : m.new_family_create()}</button>
		</div>
	</form>
</dialog>

<style>
	dialog {
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
		color: var(--text);
		width: min(34rem, 92vw);
	}
	h2 {
		margin: 0 0 0.4rem;
		font-size: 1.15rem;
	}
	.intro {
		margin: 0 0 1rem;
		font-size: 0.9rem;
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		margin-bottom: 0.75rem;
	}
	.label {
		font-weight: 600;
	}
	.hint {
		margin: 0;
		font-size: 0.85rem;
		color: var(--text-2);
	}
	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
</style>

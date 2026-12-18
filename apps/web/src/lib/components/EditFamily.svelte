<script lang="ts">
	/**
	 * EditFamily dialog on FamilyDetail (design/generated/web/screens/FamilyDetail.md, story
	 * product-01 step 6): description and status always; name and unit until the first release.
	 */
	import { enhance } from '$app/forms';
	import type { Family, Unit } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { FAMILY_STATUSES, familyStatus } from '$lib/words';

	let {
		family, units, action, error = null, open = $bindable(false),
	}: { family: Family; units: Unit[]; action: string; error?: string | null; open?: boolean } = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let busy = $state(false);
	const released = $derived(family.currentVer !== null);
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="edit-family-title">
	<form
		method="POST"
		{action}
		use:enhance={() => {
			busy = true;
			return async ({ result, update }) => {
				busy = false;
				if (result.type === 'success' || result.type === 'redirect') open = false;
				await update({ reset: false });
			};
		}}
	>
		<h2 id="edit-family-title">{m.edit_family_title({ base: family.base })}</h2>

		<div class="field">
			<span class="label"><label for="ef-base">{m.field_name()}</label><Term id="family_name" mark /></span>
			{#if released}
				<span class="mono">{family.base}</span>
				<p class="hint">{m.rule_FamilyBaseFixed()}</p>
			{:else}
				<input id="ef-base" name="base" class="mono" value={family.base} required autocomplete="off" />
				<p class="hint">{@html rich(m.edit_family_name_hint())}</p>
			{/if}
		</div>

		<div class="field">
			<span class="label"><label for="ef-unit">{m.field_unit()}</label><Term id="unit" mark /></span>
			{#if released}
				<span class="mono">{family.unitCode}</span>
				<p class="hint">{m.edit_family_unit_fixed()}</p>
			{:else}
				<select id="ef-unit" name="unitCode">
					{#each units as u (u.code)}<option value={u.code} selected={u.code === family.unitCode}>{u.code}: {u.name}</option>{/each}
				</select>
			{/if}
		</div>

		<div class="field">
			<label for="ef-desc" class="label">{m.field_description()}</label>
			<input id="ef-desc" name="description" value={family.description} required />
		</div>

		<div class="field">
			<span class="label"><label for="ef-status">{m.col_status()}</label><Term id="status_family" mark /></span>
			<select id="ef-status" name="status">
				{#each FAMILY_STATUSES as s (s)}<option value={s} selected={s === family.status}>{familyStatus(s)}</option>{/each}
			</select>
			<p class="hint">{m.edit_family_status_hint()}</p>
		</div>

		<div class="field">
			<label class="check"><input type="checkbox" name="versionStrict" checked={family.versionStrict} /> {m.edit_family_strict()}</label>
			<p class="hint">{m.edit_family_strict_hint()}</p>
		</div>

		{#if error}<p class="error" role="alert">{@html rich(error)}</p>{/if}
		<div class="actions">
			<button type="button" onclick={() => (open = false)}>{m.cancel()}</button>
			<button type="submit" class="primary" disabled={busy}>{busy ? m.draft_saving() : m.edit_family_save()}</button>
		</div>
	</form>
</dialog>

<style>
	dialog { border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); width: min(34rem, 92vw); }
	h2 { margin: 0 0 0.75rem; font-size: 1.15rem; }
	.field { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.75rem; }
	.label { font-weight: 600; }
	.check { display: flex; gap: 0.4rem; align-items: center; }
	.hint { margin: 0; font-size: 0.85rem; color: var(--text-2); }
	.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
</style>

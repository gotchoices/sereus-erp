<script lang="ts">
	/** Release dialog on DraftEditor (design/generated/web/screens/DraftEditor.md, "Release"). */
	import { enhance } from '$app/forms';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';

	let {
		ver, action, compatNotes, changeList, open = $bindable(false),
	}: { ver: number; action: string; compatNotes: string | null; changeList: string[] | null; open?: boolean } = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let error: string | null = $state(null);
	let busy = $state(false);
	$effect(() => {
		if (!dialog) return;
		if (open && !dialog.open) dialog.showModal();
		if (!open && dialog.open) dialog.close();
	});
</script>

<dialog bind:this={dialog} onclose={() => (open = false)} aria-labelledby="release-title">
	<form
		method="POST"
		{action}
		use:enhance={() => {
			busy = true;
			error = null;
			return async ({ result, update }) => {
				busy = false;
				if (result.type === 'failure') error = String(result.data?.error ?? m.release_failed());
				else await update();
			};
		}}
	>
		<h2 id="release-title"><Term id="release">{m.release_title({ ver })}</Term></h2>
		<p class="intro">{@html rich(ver === 1 ? m.release_intro_first() : m.release_intro({ ver, prev: ver - 1 }))}</p>
		{#if changeList}
			<h3>{m.release_changes({ prev: ver - 1 })}</h3>
			{#if changeList.length === 0}
				<p class="muted">{m.release_no_changes()}</p>
			{:else}
				<ul class="changes">{#each changeList as c, i (i)}<li>{c}</li>{/each}</ul>
			{/if}
		{/if}
		<label>
			<span class="label"><Term id="change_summary">{m.col_change_summary()}</Term></span>
			<textarea name="changeSummary" rows="2" required placeholder={ver === 1 ? m.release_summary_first_placeholder() : m.release_summary_placeholder()}></textarea>
		</label>
		{#if ver > 1}
			<fieldset>
				<legend><Term id="interchangeable">{m.release_interchangeable({ prev: ver - 1 })}</Term></legend>
				<p class="hint">{m.release_interchangeable_hint({ ver, prev: ver - 1 })}</p>
				<label class="inline"><input type="radio" name="interchangeable" value="yes" required /> {m.yes()}</label>
				<label class="inline"><input type="radio" name="interchangeable" value="no" /> {m.no()}</label>
			</fieldset>
		{/if}
		<label>
			<span class="label">{m.release_compat()}</span>
			<textarea name="compatNotes" rows="2" placeholder={m.release_compat_placeholder()}>{compatNotes ?? ''}</textarea>
		</label>
		<p class="warning">{m.release_final()}</p>
		{#if error}<p class="error" role="alert">{@html rich(error)}</p>{/if}
		<div class="actions">
			<button type="button" onclick={() => (open = false)}>{m.cancel()}</button>
			<button type="submit" class="primary" disabled={busy}>{busy ? m.release_busy() : m.release_title({ ver })}</button>
		</div>
	</form>
</dialog>

<style>
	dialog { border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); width: min(36rem, 92vw); }
	h2 { margin: 0 0 0.4rem; font-size: 1.15rem; }
	h3 { margin: 0 0 0.25rem; font-size: 0.95rem; }
	.intro { margin: 0 0 0.75rem; font-size: 0.9rem; }
	.changes { margin: 0 0 0.75rem; padding-left: 1.2rem; font-size: 0.9rem; max-height: 12rem; overflow: auto; }
	label { display: flex; flex-direction: column; gap: 0.25rem; margin-bottom: 0.6rem; }
	.label { font-weight: 600; }
	label.inline { display: inline-flex; flex-direction: row; gap: 0.3rem; margin-right: 1rem; }
	fieldset { border: none; padding: 0; margin: 0 0 0.6rem; }
	legend { padding: 0; margin-bottom: 0.25rem; font-weight: 600; }
	.hint { margin: 0 0 0.3rem; font-size: 0.85rem; color: var(--text-2); }
	.warning { font-size: 0.9rem; }
	.actions { display: flex; justify-content: flex-end; gap: 0.5rem; }
</style>

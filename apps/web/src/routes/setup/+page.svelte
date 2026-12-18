<script lang="ts">
	/** First run (settings-02): two choices, and nothing else works until one is made. */
	import { enhance } from '$app/forms';
	import { waitWords } from '$lib/strand-words';
	import { invalidateAll } from '$app/navigation';
	import type { ActionData, PageData } from './$types';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let choice: 'start' | 'join' | null = $state(null);
	let busy: 'start' | 'join' | null = $state(null);
	$effect(() => {
		if (form?.form === 'start' || form?.form === 'join') choice = form.form;
	});

	// A joined machine waits for its catalog: look again every few seconds.
	$effect(() => {
		if (data.phase !== 'running') return;
		const t = setInterval(() => invalidateAll(), 3000);
		return () => clearInterval(t);
	});

	const pending = (which: 'start' | 'join') => () => {
		busy = which;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = null;
		};
	};
	const v = (k: string) => (form?.values as Record<string, string> | undefined)?.[k] ?? '';
</script>

<svelte:head><title>{m.setup_title()} · WyattERP</title></svelte:head>

<div class="setup">
	{#if data.phase === 'removed' || data.phase === 'failed'}
		<h1>{m.setup_stopped()}</h1>
		<p class="error" role="alert">{@html rich(data.error ?? '')}</p>
	{:else if data.phase === 'running'}
		<h1>{m.setup_joined()}</h1>
		{#if data.needsChoice}
			<p>{@html rich(m.setup_choose())}</p>
		{:else if data.strands.length === 0}
			<p>{m.setup_not_arrived({ name: data.machineLabel ?? '' })}</p>
			<p class="muted">{m.setup_moves_on()}</p>
		{:else}
			<p>{m.setup_copying({ name: data.machineLabel ?? '' })}</p>
			<ul>{#each data.strands as s, i (i)}<li>{@html rich(m.setup_strand_state({ name: s.name ?? m.setup_catalog_default(), state: s.state === 'ready' ? m.settings_ready() : s.problem ?? waitWords(s.waiting) }))}</li>{/each}</ul>
			<p class="muted">{m.setup_moves_on()}</p>
		{/if}
	{:else}
		<h1>{m.setup_heading()}</h1>
		<p>{m.setup_intro()}</p>

		<div class="choices">
			<button type="button" class="choice" aria-pressed={choice === 'start'} onclick={() => (choice = 'start')}>
				<strong>{m.setup_start_title()}</strong>
				<span>{m.setup_start_hint()}</span>
			</button>
			<button type="button" class="choice" aria-pressed={choice === 'join'} onclick={() => (choice = 'join')}>
				<strong>{m.setup_join_title()}</strong>
				<span>{m.setup_join_hint()}</span>
			</button>
		</div>

		{#if choice === 'start'}
			<form method="POST" action="?/start" use:enhance={pending('start')}>
				<h2><Term id="installation">{m.setup_start_title()}</Term></h2>
				<label>{m.setup_company()} <input name="company" required value={v('company')} placeholder={m.setup_company_example()} /></label>
				<label>{m.setup_machine_name()} <input name="machineLabel" required value={v('machineLabel') || m.setup_machine_default()} />
					<small>{m.setup_machine_name_hint()}</small></label>
				<label>{m.setup_catalog_name()} <input name="catalogName" value={v('catalogName') || m.setup_catalog_default()} /></label>
				<label>{m.setup_purpose()} <span class="muted">{m.setup_optional()}</span>
					<input name="purpose" value={v('purpose')} placeholder={m.setup_purpose_example()} /></label>
				<label class="check"><input type="checkbox" name="starter" checked />
					{m.setup_starter()}</label>
				{#if form?.form === 'start'}<p class="error" role="alert">{@html rich(form.message)}</p>{/if}
				<button class="primary" disabled={busy !== null}>{busy === 'start' ? m.setup_starting() : m.setup_start()}</button>
				<p class="muted small">{m.setup_start_after()}</p>
			</form>
		{:else if choice === 'join'}
			<form method="POST" action="?/join" use:enhance={pending('join')}>
				<h2><Term id="invitation">{m.setup_join_title()}</Term></h2>
				<label>{m.setup_invitation()}
					<textarea name="invitation" required rows="4" placeholder="sereus-invite:1.…">{v('invitation')}</textarea>
					<small>{@html rich(m.setup_invitation_hint())}</small></label>
				<label>{m.setup_machine_name()} <input name="machineLabel" required value={v('machineLabel') || m.setup_machine_default()} /></label>
				<details>
					<summary>{m.setup_have_grant()}</summary>
					<label>{m.setup_owner_grant()} <textarea name="ownerGrant" rows="3" placeholder="sereus-owner-grant:1.…">{v('ownerGrant')}</textarea>
						<small>{m.setup_grant_hint()}</small></label>
				</details>
				{#if form?.form === 'join'}
					<p class="error" role="alert">{@html rich(form.message)}</p>
					{#if form.retryable}<p class="muted">{m.setup_retry()}</p>{/if}
				{/if}
				<button class="primary" disabled={busy !== null}>{busy === 'join' ? m.setup_joining() : m.setup_join()}</button>
			</form>
		{/if}
	{/if}
</div>

<style>
	.setup { max-width: 44rem; }
	.choices { display: flex; gap: 1rem; margin: 1rem 0; flex-wrap: wrap; }
	.choice {
		flex: 1 1 18rem; text-align: left; display: flex; flex-direction: column; gap: 0.3rem;
		padding: 0.8rem 1rem; border: 1px solid var(--border); border-radius: 6px; background: transparent; color: var(--text);
	}
	.choice[aria-pressed='true'] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
	.choice span { color: var(--text-2); font-size: 0.9rem; }
	form { display: flex; flex-direction: column; gap: 0.7rem; margin-top: 1rem; }
	h2 { font-size: 1.1rem; margin: 0; }
	label { display: flex; flex-direction: column; gap: 0.2rem; }
	label.check { flex-direction: row; align-items: flex-start; gap: 0.5rem; }
	small { color: var(--text-2); }
	form button.primary { align-self: flex-start; padding: 0.35rem 1rem; }
</style>

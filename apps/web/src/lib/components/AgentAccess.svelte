<script lang="ts">
	/**
	 * Settings › Connect an AI agent (story settings-08, domain/mcp.md §3–5): turn the agent server
	 * on or off, choose between a key per agent and no key on this computer, make keys, and copy
	 * what a fresh agent needs. One short line each; the explanations wait behind "?".
	 */
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ConfirmButton from '$lib/components/ConfirmButton.svelte';
	import Hint from '$lib/components/Hint.svelte';
	import { dayTime, m } from '$lib/i18n';

	type Key = { id: string; label: string; createdAt: string; lastUsedAt: string | null };
	let {
		enabled, open, keys, made, action,
	}: { enabled: boolean; open: boolean; keys: Key[]; made: { token: string; label: string } | null; action: (name: string) => string } = $props();

	const address = $derived(`${page.url.origin}/mcp`);
	const command = (token: string | null) =>
		`claude mcp remove --scope user wyatt; claude mcp add --scope user --transport http wyatt ${address}${token ? ` --header "Authorization: Bearer ${token}"` : ''}`;
	const json = (token: string | null) =>
		JSON.stringify({ mcpServers: { wyatt: { type: 'http', url: address, ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}) } } }, null, 2);
	const nonce = $derived(`${keys.length}.${made?.token.slice(-6) ?? ''}.${Math.random().toString(36).slice(2)}`);
	// The key in the setup to copy: a new key's, or none when keyless. With keys required and no
	// new key, there is no command to show: a key is shown only once, so the user makes one.
	const setupToken = $derived(made ? made.token : open ? null : undefined);

	let copied: string | null = $state(null);
	async function copy(value: string) {
		try {
			await navigator.clipboard.writeText(value);
			copied = value;
			setTimeout(() => {
				if (copied === value) copied = null;
			}, 1500);
		} catch {
			copied = null;
		}
	}
</script>

{#snippet block(title: string, hint: string, value: string, rows = 2)}
	<div class="block">
		<div class="block-head"><strong>{title}</strong><Hint text={hint} /> <button type="button" class="small" onclick={() => copy(value)}>{copied === value ? m.settings_copied() : m.settings_copy()}</button></div>
		<textarea readonly {rows} class="mono small">{value}</textarea>
	</div>
{/snippet}

<p class="lead">{m.agents_lead()}<Hint text={m.agents_help()} /></p>

<form method="POST" class="row" use:enhance>
	{#if enabled}
		<span class="on">{m.agents_on({ address })}</span>
		<button type="submit" formaction={action('agentsOff')}>{m.agents_turn_off()}</button>
	{:else}
		<span class="muted">{m.agents_off()}</span>
	{/if}
</form>

<form method="POST" class="row" use:enhance>
	<span>{m.agents_access()}</span>
	{#if open}
		<strong>{m.agents_open_on()}</strong><Hint text={m.agents_open_help()} />
		<button type="submit" formaction={action('agentsClosed')}>{m.agents_require_keys()}</button>
	{:else}
		<strong>{m.agents_keys_on()}</strong><Hint text={m.agents_keys_help()} />
		<button type="submit" formaction={action('agentsOpen')}>{m.agents_allow_open()}</button>
	{/if}
</form>

{#if !open}
	<form method="POST" action={action('agentKey')} class="row" use:enhance>
		<!-- One key per press: a reloaded or re-sent form carries a used nonce and makes nothing. -->
		<input type="hidden" name="nonce" value={nonce} />
		<label>{m.agents_label()} <input name="label" placeholder={m.agents_default_label()} /></label>
		<button type="submit" class="primary">{enabled ? m.agents_make_key() : m.agents_turn_on()}</button>
	</form>
{/if}

{#if enabled}
	<div class:made={!!made} class="setup" role={made ? 'status' : undefined}>
		{#if made}<p class="warn">{m.agents_key_once({ label: made.label })}<Hint text={m.agents_key_help()} /></p>{/if}
		{#if setupToken === undefined}
			<p class="need-key"><strong>{m.agents_step_add()}</strong>: {m.agents_need_key()}</p>
		{:else}
			{@render block(m.agents_step_add(), setupToken ? m.agents_step_add_help() : m.agents_step_add_help_open(), command(setupToken), 2)}
		{/if}
		{@render block(m.agents_step_prompt(), m.agents_step_prompt_help(), m.agents_prompt({ address }), 3)}
		{#if setupToken !== undefined}
			<details>
				<summary>{m.agents_step_json()}</summary>
				{@render block(m.agents_step_json(), m.agents_step_json_help(), json(setupToken), 8)}
			</details>
		{/if}
	</div>
{/if}

{#if keys.length && !open}
	<h3>{m.agents_keys()}<Hint text={m.agents_after()} /></h3>
	<table>
		<thead><tr><th>{m.agents_label()}</th><th>{m.agents_made()}</th><th>{m.agents_last_used()}</th><th></th></tr></thead>
		<tbody>
			{#each keys as k (k.id)}
				<tr>
					<td>{k.label}</td>
					<td>{dayTime(k.createdAt)}</td>
					<td>{k.lastUsedAt ? dayTime(k.lastUsedAt) : m.settings_never()}</td>
					<td class="row-tools">
						<form method="POST" use:enhance>
							<input type="hidden" name="id" value={k.id} />
							<ConfirmButton label={m.remove()} confirm={m.agents_remove_confirm({ label: k.label })} warning={m.agents_remove_warning()} formaction={action('agentRemove')} />
						</form>
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/if}

<style>
	.lead { margin: 0 0 0.5rem; }
	.row { display: flex; gap: 0.6rem; align-items: center; flex-wrap: wrap; margin: 0.4rem 0; }
	.row label { display: flex; gap: 0.4rem; align-items: center; }
	.on { color: var(--accent); font-weight: 600; }
	.setup { margin: 0.75rem 0; max-width: 56rem; }
	.made { padding: 0.5rem 0.75rem; border-left: 3px solid var(--accent); background: var(--note-bg); }
	.need-key { margin: 0.5rem 0; }
	details summary { cursor: pointer; font-size: 0.9rem; color: var(--text-2); }
	.warn { margin: 0 0 0.4rem; font-weight: 600; }
	.block { margin: 0.5rem 0; max-width: 56rem; }
	.block-head { display: flex; gap: 0.3rem; align-items: center; margin-bottom: 0.2rem; }
	.block-head button { margin-left: 0.4rem; }
	.block textarea { width: 100%; box-sizing: border-box; }
	button.small { font-size: 0.75rem; padding: 0.05rem 0.4rem; }
	h3 { font-size: 0.95rem; margin: 1rem 0 0.3rem; }
</style>

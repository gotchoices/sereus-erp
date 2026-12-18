<script lang="ts">
	/**
	 * Settings › Connect an AI agent (story settings-08, domain/mcp.md §4–5): turn the agent server
	 * on or off, make a named access key, and copy what a fresh agent needs: the address, a command
	 * that adds the server, the JSON for other clients, and a short prompt.
	 */
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import ConfirmButton from '$lib/components/ConfirmButton.svelte';
	import { dayTime, m, rich } from '$lib/i18n';

	type Key = { id: string; label: string; createdAt: string; lastUsedAt: string | null };
	let { enabled, keys, made, action }: { enabled: boolean; keys: Key[]; made: { token: string; label: string } | null; action: (name: string) => string } = $props();

	const address = $derived(`${page.url.origin}/mcp`);
	const command = (token: string) => `claude mcp add --transport http wyatt ${address} --header "Authorization: Bearer ${token}"`;
	const json = (token: string) =>
		JSON.stringify({ mcpServers: { wyatt: { type: 'http', url: address, headers: { Authorization: `Bearer ${token}` } } } }, null, 2);
	const prompt = $derived(m.agents_prompt());

	const nonce = $derived(`${keys.length}.${made?.token.slice(-6) ?? ''}.${Math.random().toString(36).slice(2)}`);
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

{#snippet block(title: string, value: string, rows = 2)}
	<div class="block">
		<div class="block-head"><strong>{title}</strong> <button type="button" class="small" onclick={() => copy(value)}>{copied === value ? m.settings_copied() : m.settings_copy()}</button></div>
		<textarea readonly {rows} class="mono small">{value}</textarea>
	</div>
{/snippet}

<p class="help">{@html rich(m.agents_help())}</p>

<form method="POST" class="row" use:enhance>
	{#if enabled}
		<span class="on">{m.agents_on({ address })}</span>
		<button type="submit" formaction={action('agentsOff')}>{m.agents_turn_off()}</button>
	{:else}
		<span class="muted">{m.agents_off()}</span>
	{/if}
</form>

<form method="POST" action={action('agentKey')} class="row" use:enhance>
	<!-- One key per press: a reloaded or re-sent form carries a used nonce and makes nothing. -->
	<input type="hidden" name="nonce" value={nonce} />
	<label>{m.agents_label()} <input name="label" placeholder={m.agents_default_label()} /></label>
	<button type="submit" class="primary">{enabled ? m.agents_make_key() : m.agents_turn_on()}</button>
</form>

{#if made}
	<div class="made" role="status">
		<p class="warn">{m.agents_key_once({ label: made.label })}</p>
		{@render block(m.agents_step_add(), command(made.token), 2)}
		{@render block(m.agents_step_json(), json(made.token), 8)}
		{@render block(m.agents_step_prompt(), prompt, 4)}
		<p class="muted small">{m.agents_after()}</p>
	</div>
{:else if enabled && keys.length}
	<p class="muted small">{m.agents_prompt_only()}</p>
	{@render block(m.agents_step_prompt_again(), prompt, 4)}
{/if}

{#if keys.length}
	<h3>{m.agents_keys()}</h3>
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
	.help { color: var(--text-2); margin: 0 0 0.5rem; max-width: 50rem; }
	.row { display: flex; gap: 0.6rem; align-items: flex-end; flex-wrap: wrap; margin: 0.4rem 0; }
	.row label { display: flex; flex-direction: column; }
	.on { color: var(--accent); font-weight: 600; }
	.made { margin: 0.75rem 0; padding: 0.5rem 0.75rem; border-left: 3px solid var(--accent); background: var(--note-bg); max-width: 56rem; }
	.warn { margin: 0 0 0.4rem; font-weight: 600; }
	.block { margin: 0.5rem 0; max-width: 56rem; }
	.block-head { display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.2rem; }
	.block textarea { width: 100%; box-sizing: border-box; }
	button.small { font-size: 0.75rem; padding: 0.05rem 0.4rem; }
	h3 { font-size: 0.95rem; margin: 1rem 0 0.3rem; }
</style>

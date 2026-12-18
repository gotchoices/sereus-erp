<script lang="ts">
	/**
	 * Settings (settings-01 this machine, -03 machines, -04 owner keys, -05 strands, -07 backup).
	 * Moving a machine (settings-06) is Invite, an owner grant, then Remove: the help under
	 * Machines says so, and there is no control of its own.
	 */
	import { enhance } from '$app/forms';
	import { waitWords } from '$lib/strand-words';
	import type { ActionData, PageData } from './$types';
	import { page } from '$app/state';
	import ConfirmButton from '$lib/components/ConfirmButton.svelte';
	import Term from '$lib/components/Term.svelte';
	import AgentAccess from '$lib/components/AgentAccess.svelte';
	import { m, rich, num, dayTime, list } from '$lib/i18n';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	const s = $derived(data.status);
	const variant = $derived(page.data.status?.variant ?? null);
	const owner = $derived(Boolean(s?.owner));
	const others = $derived(data.machines?.filter((x) => !x.self) ?? []);
	const waiting = $derived(data.invitations?.filter((i) => i.live && !i.withdrawn && i.used === 0) ?? []);
	const result = (section: string) => (form?.section === section ? form : null);
	const ok = (section: string) => {
		const r = result(section);
		return r && r.ok ? (r.result as Record<string, unknown>) : null;
	};
	const failed = (section: string) => {
		const r = result(section);
		return r && !r.ok ? (r as { message: string }).message : null;
	};

	const short = (id: string) => (id.length > 12 ? `…${id.slice(-12)}` : id);
	let copied: string | null = $state(null);
	async function copy(value: string) {
		try {
			await navigator.clipboard.writeText(value);
			copied = value;
			setTimeout(() => { if (copied === value) copied = null; }, 1500);
		} catch {
			copied = null;
		}
	}
	function ago(ms: number | null): string {
		if (ms === null) return m.settings_not_yet();
		const sec = Math.max(0, Math.round((Date.now() - ms) / 1000));
		if (sec < 60) return m.settings_just_now();
		if (sec < 3600) return m.settings_minutes_ago({ count: num(Math.round(sec / 60)) });
		if (sec < 86400) return m.settings_hours_ago({ count: num(Math.round(sec / 3600)) });
		const days = Math.round(sec / 86400);
		return m.settings_days_ago({ count: num(days), n: days });
	}
	const when = (iso: string | null) => (iso ? dayTime(iso.endsWith('Z') ? iso : iso + 'Z') : m.settings_never());
	const counted = (fn: (i: { count: string; n: number }) => string, n: number) => fn({ count: num(n), n });
	let removing: string | null = $state(null);
	let editing: string | null = $state(null);
</script>

<svelte:head><title>{m.settings_title()} · WyattERP</title></svelte:head>

<h1>{m.settings_title()}</h1>

{#snippet copyable(value: string, label = m.settings_copy())}
	<button type="button" class="small" onclick={() => copy(value)}>{copied === value ? m.settings_copied() : label}</button>
{/snippet}

{#snippet secret(value: string, warning: string)}
	<div class="secret">
		<p class="warn">{warning}</p>
		<textarea readonly rows="4" class="mono small">{value}</textarea>
		{@render copyable(value, m.settings_copy_text())}
	</div>
{/snippet}

{#if data.error}
	<p class="error" role="alert">{@html rich(data.error)}</p>
{:else if !s}
	<p>{variant ? m.settings_memory_variant({ variant }) : m.settings_memory()}</p>
{:else}
	<nav class="toc" aria-label={m.settings_toc_label()}>
		<a href="#machine">{m.settings_this_machine()}</a> · <a href="#machines">{m.settings_machines()}</a> · <a href="#owner-keys">{m.settings_owner_keys()}</a> ·
		<a href="#strands">{m.settings_catalogs()}</a> · <a href="#backup">{m.settings_backup()}</a> · <a href="#agents">{m.agents_title()}</a>
	</nav>

	<!-- settings-01 -->
	<section id="machine">
		<h2><Term id="machine">{m.settings_this_machine()}</Term></h2>
		<dl>
			<dt>{m.settings_name()}</dt><dd>{s.machineLabel}</dd>
			<dt>{m.settings_id()}</dt><dd><span class="mono" title={s.peerId ?? ''}>{short(s.peerId ?? '')}</span>{#if s.peerId}{@render copyable(s.peerId)}{/if}</dd>
			<dt>{m.settings_role()}</dt><dd>{s.owner ? m.settings_role_owner() : m.settings_role_member()}</dd>
			<dt><Term id="installation">{m.settings_installation()}</Term></dt><dd>{s.origin === 'founded' ? m.settings_origin_founded() : m.settings_origin_joined()}</dd>
			<dt>{m.settings_connected()}</dt>
			<dd>{#if others.length === 0}{m.settings_connected_none()}{:else}{m.settings_connected_count({ connected: num(s.connected), total: num(others.length), n: others.length })}{/if}</dd>
			<dt>{m.settings_data_folder()}</dt><dd class="mono small">{s.home}</dd>
			<dt>{m.settings_reachable()}</dt>
			<dd class="addresses">
				{#if s.addresses.length === 0}<span class="muted">{m.settings_not_listening()}</span>
				{:else}<ul class="mono small">{#each s.addresses as a (a)}<li>{a}</li>{/each}</ul>{/if}
			</dd>
		</dl>
	</section>

	<!-- settings-03 -->
	<section id="machines">
		<h2><Term id="machine">{m.settings_machines()}</Term></h2>
		<p class="help">{m.settings_machines_help()}</p>
		{#if failed('machines')}<p class="error" role="alert">{@html rich(failed('machines') ?? '')}</p>{/if}
		{#if data.machines === null}
			<p class="muted">{m.settings_machines_unreadable()}</p>
		{:else}
			<table>
				<thead><tr><th>{m.settings_name()}</th><th>{m.settings_id()}</th><th>{m.settings_connected()}</th><th>{m.settings_col_last_heard()}</th><th></th></tr></thead>
				<tbody>
					{#each data.machines as mc (mc.peerId)}
						<tr>
							<td>{mc.label ?? m.settings_unnamed()}{#if mc.self}{" "}<span class="muted small">{m.settings_is_this_machine()}</span>{/if}</td>
							<td><span class="mono small" title={mc.peerId}>{short(mc.peerId)}</span></td>
							<td>{mc.self ? '' : mc.connected ? m.yes() : m.no()}</td>
							<td>{mc.self ? '' : ago(mc.lastHeard)}</td>
							<td class="row-tools">
								{#if owner && !mc.self}
									{#if removing === mc.peerId}
										<form method="POST" action="?/removeMachine" use:enhance class="inline">
											<input type="hidden" name="peerId" value={mc.peerId} />
											<span class="small">{m.settings_remove_machine_ask({ name: mc.label ?? short(mc.peerId) })}</span>
											<label class="small"><input type="checkbox" name="acceptLoss" /> {m.settings_accept_loss()}</label>
											<button class="danger">{m.remove()}</button>
											<button type="button" onclick={() => (removing = null)}>{m.cancel()}</button>
										</form>
									{:else}
										<button type="button" class="small" onclick={() => (removing = mc.peerId)}>{m.settings_remove_more()}</button>
									{/if}
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		{#if owner}
			<h3><Term id="invitation">{m.settings_invite_title()}</Term></h3>
			<form method="POST" action="?/invite" use:enhance class="row">
				<label>{m.settings_for()} <input name="label" placeholder={m.settings_invite_for_example()} class="mid" /></label>
				<label>{m.settings_invite_days()} <input name="days" type="number" min="1" max="30" value="7" class="tiny" /></label>
				<button class="primary">{m.settings_invite_make()}</button>
			</form>
			{#if failed('invite')}<p class="error" role="alert">{@html rich(failed('invite') ?? '')}</p>{/if}
			{#if ok('invite')}
				{@const inv = ok('invite') as { invitation: string; expiresAt: string | null; reach: string }}
				{@render secret(inv.invitation, m.settings_invite_warning())}
				<p class="small">
					{@html rich(m.settings_invite_next({ until: when(inv.expiresAt) }))}
					{#if inv.reach === 'issuer-only'}<strong>{m.settings_invite_issuer_only()}</strong>{/if}
				</p>
			{/if}

			{#if waiting.length}
				<h3>{m.settings_invitations_waiting()}</h3>
				{#if failed('invitations')}<p class="error" role="alert">{@html rich(failed('invitations') ?? '')}</p>{/if}
				<table>
					<thead><tr><th>{m.settings_for()}</th><th>{m.settings_col_expires()}</th><th></th></tr></thead>
					<tbody>
						{#each waiting as i (i.key)}
							<tr>
								<td>{i.label ?? m.settings_any_machine()}</td>
								<td>{when(i.expiresAt)}</td>
								<td class="row-tools">
									<form method="POST" use:enhance class="inline">
										<input type="hidden" name="key" value={i.key} />
										<ConfirmButton label={m.settings_withdraw()} confirm={m.settings_withdraw_confirm()} formaction="?/withdraw" />
									</form>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			{/if}
		{/if}
	</section>

	<!-- settings-04 -->
	<section id="owner-keys">
		<h2><Term id="owner_key">{m.settings_owner_keys()}</Term></h2>
		<p class="help">{m.settings_owner_keys_help()}</p>
		{#if failed('owner-keys')}<p class="error" role="alert">{@html rich(failed('owner-keys') ?? '')}</p>{/if}
		{#if data.ownerKeys}
			{#if data.ownerKeys.length === 1}
				<p class="notice">{data.ownerKeys[0]?.heldHere ? m.settings_one_owner_key_here() : m.settings_one_owner_key()}</p>
			{/if}
			<table>
				<thead><tr><th>{m.settings_label()}</th><th>{m.settings_fingerprint()}</th><th>{m.settings_on_this_machine()}</th><th></th></tr></thead>
				<tbody>
					{#each data.ownerKeys as k (k.key)}
						<tr>
							<td>{k.label ?? m.settings_unlabeled()}</td>
							<td class="mono">{k.fingerprint}</td>
							<td>{k.heldHere ? m.yes() : ''}</td>
							<td class="row-tools">
								{#if owner && !k.heldHere && data.ownerKeys.length > 1}
									<form method="POST" use:enhance class="inline">
										<input type="hidden" name="key" value={k.key} />
										<ConfirmButton label={m.remove()} confirm={m.settings_remove_owner_key_confirm()} formaction="?/removeOwnerKey" />
									</form>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{/if}

		{#if owner}
			<h3><Term id="recovery_key">{m.settings_recovery_title()}</Term></h3>
			<p class="help">{m.settings_recovery_help()}</p>
			<form method="POST" action="?/recoveryKey" use:enhance class="row">
				<label>{m.settings_label()} <input name="label" value={m.settings_recovery_default_label()} class="mid" /></label>
				<button class="primary">{m.settings_recovery_make()}</button>
			</form>
			{#if ok('recovery')}{@render secret((ok('recovery') as { grant: string }).grant, m.settings_recovery_warning())}{/if}
			{#if failed('recovery')}<p class="error" role="alert">{@html rich(failed('recovery') ?? '')}</p>{/if}

			<h3>{m.settings_grant_title()}</h3>
			<form method="POST" action="?/ownerGrant" use:enhance class="row">
				<label>{m.settings_for()} <input name="label" placeholder={m.settings_grant_for_example()} class="mid" required /></label>
				<button>{m.settings_grant_make()}</button>
			</form>
			{#if ok('grant')}
				{@render secret((ok('grant') as { grant: string }).grant, m.settings_grant_warning())}
				<p class="small">{@html rich(m.settings_grant_next())}</p>
			{/if}
			{#if failed('grant')}<p class="error" role="alert">{@html rich(failed('grant') ?? '')}</p>{/if}

			{#if data.ownerKeys?.some((k) => k.heldHere)}
				<h3>{m.settings_export_title()}</h3>
				<p class="help">{m.settings_export_help()}</p>
				<form method="POST" action="?/exportKey" use:enhance class="row">
					<label>{m.settings_passphrase()} <input name="passphrase" type="password" minlength="8" required class="mid" autocomplete="new-password" /></label>
					<button>{m.settings_export()}</button>
				</form>
				{#if ok('export-key')}{@render secret((ok('export-key') as { text: string }).text, m.settings_export_warning())}{/if}
				{#if failed('export-key')}<p class="error" role="alert">{@html rich(failed('export-key') ?? '')}</p>{/if}
			{/if}
		{:else}
			<h3>{m.settings_redeem_title()}</h3>
			<p class="help">{m.settings_redeem_help()}</p>
			<form method="POST" action="?/redeemGrant" use:enhance>
				<textarea name="grant" rows="3" class="mono small wide" required placeholder="sereus-owner-grant:…"></textarea>
				<button>{m.settings_redeem()}</button>
			</form>
			{#if failed('redeem')}<p class="error" role="alert">{@html rich(failed('redeem') ?? '')}</p>{/if}
		{/if}
	</section>

	<!-- settings-05 -->
	<section id="strands">
		<h2><Term id="catalog">{m.settings_catalogs()}</Term></h2>
		<p class="help">{m.settings_catalogs_help()}</p>
		{#if data.choose && s.needsChoice}<p class="notice">{m.settings_choose_notice()}</p>{/if}
		{#if failed('strands')}<p class="error" role="alert">{@html rich(failed('strands') ?? '')}</p>{/if}
		<table>
			<thead><tr><th>{m.settings_name()}</th><th>{m.settings_what_for()}</th><th>{m.settings_company()}</th><th>{m.settings_on_this_machine()}</th><th></th></tr></thead>
			<tbody>
				{#each s.strands as x (x.id)}
					<tr>
						{#if editing === x.id}
							<td colspan="5">
								<form method="POST" action="?/about" use:enhance={() => async ({ update }) => { await update(); editing = null; }} class="row">
									<input type="hidden" name="id" value={x.id} />
									<label>{m.settings_name()} <input name="name" value={x.name ?? ''} required class="mid" /></label>
									<label>{m.settings_for()} <input name="purpose" value={x.purpose ?? ''} class="wide" /></label>
									<label>{m.settings_company()} <input name="company" value={x.company ?? ''} class="mid" /></label>
									<button class="primary">{m.settings_save()}</button>
									<button type="button" onclick={() => (editing = null)}>{m.cancel()}</button>
								</form>
							</td>
						{:else}
							<td>{x.name ?? m.settings_catalog()}{#if x.current}{" "}<span class="muted small">{m.settings_in_use_here()}</span>{/if}</td>
							<td>{x.purpose || ''}</td>
							<td>{x.company ?? ''}</td>
							<td>{#if x.writable}{m.settings_ready()}{:else if x.problem}{@html rich(x.problem)}{:else}{waitWords(x.waiting)}{/if}</td>
							<td class="row-tools">
								{#if x.writable && !x.current}
									<form method="POST" action="?/useStrand" use:enhance class="inline">
										<input type="hidden" name="id" value={x.id} /><button class="small">{m.settings_work_here()}</button>
									</form>
								{/if}
								{#if x.writable}<button type="button" class="small" onclick={() => (editing = x.id)}>{m.settings_edit()}</button>{/if}
							</td>
						{/if}
					</tr>
				{/each}
			</tbody>
		</table>
		{#if owner}
			{#if s.canFound}
				<details>
					<summary>{m.settings_found_summary()}</summary>
					<form method="POST" action="?/found" use:enhance class="stack">
						<p class="help">{m.settings_found_help()}</p>
						<label>{m.settings_name()} <input name="name" required class="mid" placeholder={m.settings_found_name_example()} /></label>
						<label>{m.settings_what_for()} <input name="purpose" class="wide" placeholder={m.settings_found_purpose_example()} /></label>
						<label class="check"><input type="checkbox" name="starter" checked /> {m.settings_found_starter()}</label>
						<button class="primary">{m.settings_found_button()}</button>
					</form>
				</details>
				{#if failed('found')}<p class="error" role="alert">{@html rich(failed('found') ?? '')}</p>{/if}
			{:else}
				<p class="muted small">{m.settings_found_later()}</p>
			{/if}
		{/if}
	</section>

	<!-- settings-07 -->
	<section id="backup">
		<h2>{m.settings_backup()}</h2>
		<p class="help">{m.settings_backup_help()}</p>
		<p><a class="button" href="/settings/export" download>{m.settings_export_catalog()}</a></p>
		<h3>{m.settings_restore_title()}</h3>
		<p class="help">{m.settings_restore_help()}</p>
		{#if ok('restore') && (ok('restore') as { preview?: unknown }).preview}
			{@const r = ok('restore') as { preview: { families: number; parts: number; partNumbers: number; exportedAt: string; name: string | null; company: string | null }; yaml: string }}
			{@const name = r.preview.name ?? m.settings_catalog()}
			<form method="POST" action="?/restoreConfirmed" use:enhance class="stack">
				<p>{m.settings_restore_preview({
					catalog: r.preview.company ? m.settings_restore_of_company({ company: r.preview.company, name }) : name,
					when: when(r.preview.exportedAt),
					counts: list([
						counted(m.settings_restore_families, r.preview.families),
						counted(m.settings_restore_parts, r.preview.parts),
						counted(m.settings_restore_part_numbers, r.preview.partNumbers),
					]),
					into: page.data.status?.strandName ?? '',
				})}</p>
				<textarea name="yaml" hidden>{r.yaml}</textarea>
				<button class="primary">{m.settings_restore()}</button>
			</form>
		{:else}
			<form method="POST" action="?/restore" enctype="multipart/form-data" use:enhance class="row">
				<input type="file" name="file" accept=".yaml,.yml,application/yaml,text/yaml" required />
				<button>{m.settings_read_file()}</button>
			</form>
		{/if}
		{#if ok('restore') && (ok('restore') as { restored?: unknown }).restored}
			<p class="notice">{m.settings_restored({ counts: list(Object.entries((ok('restore') as { restored: Record<string, number> }).restored).map(([table, n]) => m.settings_restored_table({ count: num(n), table }))) })}</p>
		{/if}
		{#if failed('restore')}<p class="error" role="alert">{@html rich(failed('restore') ?? '')}</p>{/if}
	</section>
{/if}

{#if !data.error}
	<!-- settings-08 -->
	<section id="agents">
		<h2>{m.agents_title()}</h2>
		<AgentAccess
			enabled={data.agents.enabled}
			open={data.agents.open}
			keys={data.agents.keys}
			made={ok('agents') && (ok('agents') as { token?: string }).token ? (ok('agents') as { token: string; label: string }) : null}
			action={(name) => `?/${name}${variant ? `&variant=${variant}` : ''}`}
		/>
		{#if failed('agents')}<p class="error" role="alert">{failed('agents')}</p>{/if}
	</section>
{/if}

<style>
	section { margin-top: 1.5rem; max-width: 62rem; }
	h2 { font-size: 1.1rem; margin: 0 0 0.4rem; }
	h3 { font-size: 0.95rem; margin: 1rem 0 0.3rem; }
	.toc { font-size: 0.9rem; }
	.help { color: var(--text-2); margin: 0 0 0.5rem; max-width: 50rem; }
	.notice { background: var(--highlight); padding: 0.4rem 0.6rem; border-radius: 4px; }
	dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.3rem 1rem; margin: 0; }
	dt { color: var(--text-2); }
	dd { margin: 0; display: flex; gap: 0.5rem; align-items: center; }
	dd.addresses ul { margin: 0; padding-left: 1.1rem; }
	button.small { font-size: 0.75rem; padding: 0.05rem 0.4rem; }
	.row { display: flex; gap: 0.6rem; align-items: flex-end; flex-wrap: wrap; }
	.stack { display: flex; flex-direction: column; gap: 0.5rem; align-items: flex-start; margin-top: 0.5rem; }
	.stack label { display: flex; flex-direction: column; }
	label.check { flex-direction: row !important; gap: 0.4rem; }
	form.inline { display: inline-flex; gap: 0.4rem; align-items: center; flex-wrap: wrap; }
	.secret { margin: 0.5rem 0; display: flex; flex-direction: column; gap: 0.3rem; align-items: flex-start; max-width: 50rem; }
	.secret textarea { width: 100%; }
	.warn { margin: 0; font-weight: 600; }
	.danger { color: var(--danger); }
	textarea.wide { min-width: 30rem; }
</style>

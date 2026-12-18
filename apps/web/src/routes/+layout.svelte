<script lang="ts">
	/**
	 * The shell (design/specs/web/navigation.md, "Shell"): sections, the catalog's name, one
	 * search, the Guide, connection status and Settings.
	 */
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import { page } from '$app/state';
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import { m } from '$lib/i18n';
	import '../app.css';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	const q = (path: string) => (data.keep ? `${path}?${data.keep}` : path);
	const ready = $derived(!data.setup || data.setup.ready);
	const on = (prefix: string) => (page.url.pathname.startsWith(prefix) ? 'page' : undefined);
	const searched = $derived(page.url.pathname === '/product/search' ? (page.url.searchParams.get('q') ?? '') : '');

	// Live pages (product-06 step 7): when the catalog changes, here or on another machine, the
	// page loads its data again. Pages keep their own state (open dialogs, unsaved drafts: the
	// draft editor decides for itself what to do with a newer draft).
	onMount(() => {
		if (!('EventSource' in window)) return;
		let timer: ReturnType<typeof setTimeout> | undefined;
		const source = new EventSource('/events');
		source.addEventListener('catalog', () => {
			clearTimeout(timer);
			timer = setTimeout(() => void invalidateAll(), 250);
		});
		return () => {
			clearTimeout(timer);
			source.close();
		};
	});
</script>

<header class="topbar">
	<a class="brand" href={q('/')}>WyattERP</a>
	<nav aria-label={m.shell_sections()}>
		{#if ready}
			<a href={q('/product')} class="section" aria-current={on('/product')}>{m.shell_product()}</a>
		{/if}
	</nav>
	{#if ready}
		<form class="search" method="GET" action="/product/search" role="search">
			{#if data.status.variant}<input type="hidden" name="variant" value={data.status.variant} />{/if}
			<input type="search" name="q" value={searched} placeholder={m.search_placeholder()} aria-label={m.search_label()} title={m.search_hint()} />
		</form>
	{:else}
		<span class="search"></span>
	{/if}
	{#if data.status.strandName}
		<a class="strand" href="/settings#strands" title={m.shell_catalog_title({ company: data.status.company ?? '', machine: data.status.machineLabel ?? '' })}>{data.status.strandName}</a>
	{/if}
	{#if data.status.label}<span class="label">{data.status.label}</span>{/if}
	<span class="status" title={data.status.peerId ?? ''}>
		{#if data.status.mode === 'memory'}
			{m.shell_status_memory({ variant: data.status.variant ?? '' })}
		{:else if data.status.connected}
			{m.shell_status_connected()}
		{:else}
			{m.shell_status_alone()}
		{/if}
	</span>
	<a href={q('/guide')} class="section" aria-current={on('/guide')}>{m.shell_guide()}</a>
	{#if !data.setup || data.setup.phase === 'running'}<a href={q('/settings')} class="section" aria-current={on('/settings')}>{m.shell_settings()}</a>{/if}
</header>

<main>
	{@render children()}
</main>

<style>
	.topbar {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		padding: 0.5rem 1rem;
		border-bottom: 1px solid var(--border);
	}
	.brand {
		font-weight: 600;
		color: var(--text);
		text-decoration: none;
	}
	nav {
		display: flex;
		gap: 1rem;
	}
	.search {
		flex: 1;
		display: flex;
	}
	.search input {
		width: 100%;
		max-width: 26rem;
	}
	.section {
		text-decoration: none;
		padding: 0.2rem 0;
		border-bottom: 2px solid transparent;
	}
	.section[aria-current='page'] {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	.label {
		font-size: 0.8rem;
		font-weight: 600;
		padding: 0.1rem 0.5rem;
		border-radius: 3px;
		background: var(--highlight);
		color: var(--text);
	}
	.strand {
		font-size: 0.875rem;
		color: var(--text);
		text-decoration: none;
		border: 1px solid var(--border);
		border-radius: 3px;
		padding: 0.05rem 0.45rem;
	}
	.status {
		color: var(--text-2);
		font-size: 0.875rem;
	}
	main {
		padding: 1rem;
		max-width: 80rem;
	}
</style>

/** Search (design/generated/web/screens/Search.md): the top bar's one search (product-06). */
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { Family, Part } from '@wyatt/core/catalog';
import { backendFor } from '$lib/server/data';
import { searchCatalog } from '$lib/server/search';
import { familyHref, partHref } from '$lib/links';
import type { ParamInfo } from '$lib/partname';

export const load: PageServerLoad = async ({ url }) => {
	const { catalog } = await backendFor(url);
	const keep = url.searchParams.get('variant') ? `variant=${url.searchParams.get('variant')}` : '';
	const q = (url.searchParams.get('q') ?? '').trim();
	const empty = { q, families: [] as Family[], parts: [] as Part[], params: {} as Record<string, ParamInfo[]>, configuration: null as { base: string; text: string; ok: boolean } | null, more: false, error: null as string | null };
	if (!q) return empty;
	const r = await searchCatalog(catalog, q);
	if (r.kind === 'part') redirect(303, partHref(r.part.id, keep));
	if (r.kind === 'family') redirect(303, familyHref(r.family.base, keep));
	if (r.kind === 'error') return { ...empty, error: r.error };
	return { q, families: r.families, parts: r.parts, params: r.params, configuration: r.configuration, more: r.more, error: null };
};

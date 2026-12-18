/** Search (design/generated/web/screens/Search.md): the top bar's one search (product-06). */
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { backendFor } from '$lib/server/data';
import { familiesOf, parametersOf } from '$lib/server/params';
import { familyHref, partHref } from '$lib/links';
import { errorText } from '$lib/errors';
import type { Family, Part } from '@wyatt/core/catalog';
import type { ParamInfo } from '$lib/partname';

const LIMIT = 100;

export const load: PageServerLoad = async ({ url }) => {
	const { catalog } = await backendFor(url);
	const keep = url.searchParams.get('variant') ? `variant=${url.searchParams.get('variant')}` : '';
	const q = (url.searchParams.get('q') ?? '').trim();
	const empty = { q, families: [] as Family[], parts: [] as Part[], params: {} as Record<string, ParamInfo[]>, configuration: null, more: false, error: null as string | null };
	if (!q) return empty;

	// A part number or a partname (in any spelling of its values) opens the part; a family name, the family.
	const part = await catalog.parts.get({ partname: q });
	if (part.ok) redirect(303, partHref(part.value.id, keep));
	const fam = await catalog.families.get(q);
	if (fam.ok) redirect(303, familyHref(fam.value.base, keep));

	// A configuration of a family that is not (yet) a part: say so, and why, rather than "nothing".
	let configuration: { base: string; text: string; ok: boolean } | null = null;
	const config = /^([^(\s]+)\s*\((.*)\)$/.exec(q);
	if (config) {
		const base = config[1]!;
		const f = await catalog.families.get(base);
		if (f.ok) {
			const c = await catalog.parts.canonical(base, config[2]!.split(',').map((s) => s.trim()));
			configuration = c.ok ? { base, text: `${base}(${c.value.join(',')})`, ok: true } : { base, text: errorText(c.error), ok: false };
		}
	}

	const [families, parts] = await Promise.all([catalog.families.list({ text: q }), catalog.parts.list()]);
	if (!families.ok) return { ...empty, error: errorText(families.error) };
	const t = q.toLowerCase();
	const matched = (parts.ok ? parts.value : []).filter((p) => p.partname.toLowerCase().includes(t) || String(p.pnum ?? '').startsWith(t));
	matched.sort((a, b) => a.partname.localeCompare(b.partname));
	const shownParts = matched.slice(0, LIMIT);
	const params = await parametersOf(catalog, await familiesOf(catalog, shownParts.map((p) => p.familyId)));
	return {
		q,
		families: families.value.slice(0, LIMIT),
		parts: shownParts,
		params,
		configuration,
		more: families.value.length > LIMIT || matched.length > LIMIT,
		error: null,
	};
};

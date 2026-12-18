/**
 * The catalog's one search (product-06; design/generated/web/screens/Search.md), shared by the
 * Search screen and the agent tool `catalog_search` (domain/mcp.md §1: one implementation).
 */
import type { CatalogModel, Family, Part } from '@wyatt/core/catalog';
import { errorText } from '$lib/errors';
import type { ParamInfo } from '$lib/partname';
import { familiesOf, parametersOf } from './params';

export const SEARCH_LIMIT = 100;

export type SearchResult =
	| { kind: 'part'; part: Part }
	| { kind: 'family'; family: Family }
	| {
			kind: 'list';
			families: Family[];
			parts: Part[];
			params: Record<string, ParamInfo[]>;
			/** A configuration of a family that is not a part: valid (its canonical partname), or why not. */
			configuration: { base: string; text: string; ok: boolean } | null;
			more: boolean;
	  }
	| { kind: 'error'; error: string };

export async function searchCatalog(catalog: CatalogModel, query: string): Promise<SearchResult> {
	const q = query.trim();
	// A part number or a partname (in any spelling of its values) is the part; a family name, the family.
	const part = await catalog.parts.get({ partname: q });
	if (part.ok) return { kind: 'part', part: part.value };
	const fam = await catalog.families.get(q);
	if (fam.ok) return { kind: 'family', family: fam.value };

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
	if (!families.ok) return { kind: 'error', error: errorText(families.error) };
	const t = q.toLowerCase();
	const matched = (parts.ok ? parts.value : []).filter((p) => p.partname.toLowerCase().includes(t) || String(p.pnum ?? '').startsWith(t));
	matched.sort((a, b) => a.partname.localeCompare(b.partname));
	const shownParts = matched.slice(0, SEARCH_LIMIT);
	const params = await parametersOf(catalog, await familiesOf(catalog, shownParts.map((p) => p.familyId)));
	return {
		kind: 'list',
		families: families.value.slice(0, SEARCH_LIMIT),
		parts: shownParts,
		params,
		configuration,
		more: families.value.length > SEARCH_LIMIT || matched.length > SEARCH_LIMIT,
	};
}

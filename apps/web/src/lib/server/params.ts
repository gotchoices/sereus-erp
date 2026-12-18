/**
 * Each family's parameters, for showing what partname values mean (global/ui.md, "Showing
 * partnames and values"). From the current version, or the draft of a family never released.
 */
import type { CatalogModel, Family } from '@wyatt/core/catalog';
import type { ParamInfo } from '$lib/partname';

export async function parametersOf(catalog: CatalogModel, families: Family[]): Promise<Record<string, ParamInfo[]>> {
	const out: Record<string, ParamInfo[]> = {};
	await Promise.all(
		families.map(async (f) => {
			const ver = f.currentVer ?? f.draftVer;
			if (ver === null) return;
			const v = await catalog.versions.get(f.id, ver);
			if (v.ok) out[f.id] = v.value.parameters.map(({ var: name, type, unitCode, description, allowed }) => ({ var: name, type, unitCode, description, allowed }));
		}),
	);
	return out;
}

/** The families the given parts belong to, by id. */
export async function familiesOf(catalog: CatalogModel, familyIds: Iterable<string>): Promise<Family[]> {
	const ids = [...new Set(familyIds)];
	const got = await Promise.all(ids.map((id) => catalog.families.get(id)));
	return got.flatMap((r) => (r.ok ? [r.value] : []));
}

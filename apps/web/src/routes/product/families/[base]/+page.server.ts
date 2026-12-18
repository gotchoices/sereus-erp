/** FamilyDetail (design/generated/web/screens/FamilyDetail.md). */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { backendFor } from '$lib/server/data';
import { componentsOf } from '$lib/server/params';
import { errorText, familyCreateError } from '$lib/errors';
import type { FamilyPatch, FamilyStatus } from '@wyatt/core/catalog';
import { draftHref, familiesHref, familyHref } from '$lib/links';
import { approve } from '$lib/server/approve';
import { m } from '$lib/i18n';

const keepOf = (url: URL) => (url.searchParams.get('variant') ? `variant=${url.searchParams.get('variant')}` : '');

export const load: PageServerLoad = async ({ params, url }) => {
	const { catalog } = await backendFor(url);
	const family = await catalog.families.get(params.base);
	if (!family.ok) {
		if (family.error.kind === 'not-found') error(404, m.family_not_found({ base: params.base }));
		error(503, errorText(family.error));
	}
	const f = family.value;
	// The family as it is now: its current version, or the draft of a family never released.
	const shownVer = f.currentVer ?? f.draftVer;
	const [versions, parts, usedIn, classes, units, operations, shown] = await Promise.all([
		catalog.versions.list(f.id), catalog.parts.list({ familyId: f.id }), catalog.families.whereUsed(f.base),
		catalog.classes.list(), catalog.units.list(), catalog.operations.list(),
		shownVer === null ? Promise.resolve(null) : catalog.versions.get(f.id, shownVer),
	]);
	const definition = shown?.ok ? shown.value : null;
	// Families that use this one, with their descriptions (each named once, at its latest version).
	const users = new Map<string, { base: string; description: string; vers: number[]; qty: string }>();
	for (const u of usedIn.ok ? usedIn.value : []) {
		const e = users.get(u.base);
		if (e) e.vers.push(u.ver);
		else users.set(u.base, { base: u.base, description: '', vers: [u.ver], qty: u.qty });
	}
	for (const e of users.values()) {
		const uf = await catalog.families.get(e.base);
		if (uf.ok) e.description = uf.value.description;
	}
	return {
		family: f,
		versions: versions.ok ? versions.value : [],
		definition,
		components: await componentsOf(catalog, definition),
		operations: Object.fromEntries((operations.ok ? operations.value : []).map((o) => [o.code, o.description])),
		parts: parts.ok ? parts.value : [],
		usedIn: [...users.values()],
		cls: classes.ok ? classes.value.find((c) => c.prefix === f.classPrefix) ?? null : null,
		unit: units.ok ? units.value.find((u) => u.code === f.unitCode) ?? null : null,
		units: units.ok ? units.value : [],
	};
};

export const actions: Actions = {
	startDraft: async ({ params, url }) => {
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { error: errorText(fam.error) });
		const r = await catalog.versions.startDraft(fam.value.id);
		if (!r.ok) return fail(400, { error: errorText(r.error) });
		redirect(303, draftHref(fam.value.base, keepOf(url)));
	},
	discardDraft: async ({ params, url }) => {
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { error: errorText(fam.error) });
		const r = await catalog.versions.discardDraft(fam.value.id);
		if (!r.ok) return fail(400, { error: errorText(r.error) });
		return { done: m.family_draft_discarded({ ver: fam.value.draftVer ?? 0 }) };
	},
	approve: ({ request, url }) => approve(request, url),
	update: async ({ params, request, url }) => {
		const form = await request.formData();
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { editError: errorText(fam.error) });
		const f = fam.value;
		const patch: FamilyPatch = {
			description: String(form.get('description') ?? '').trim(),
			status: String(form.get('status') ?? f.status) as FamilyStatus,
			versionStrict: form.get('versionStrict') === 'on',
		};
		// Name and unit only before the first release (story product-01 step 6).
		if (f.currentVer === null) {
			const base = String(form.get('base') ?? f.base).trim();
			if (base !== f.base) patch.base = base;
			const unitCode = String(form.get('unitCode') ?? f.unitCode);
			if (unitCode !== f.unitCode) patch.unitCode = unitCode;
		}
		const r = await catalog.families.update(f.id, patch);
		if (!r.ok) {
			const classes = await catalog.classes.list();
			const text = patch.base ? familyCreateError(r.error, { base: patch.base }, classes.ok ? classes.value : []) : errorText(r.error);
			return fail(400, { editError: text });
		}
		// A new name is a new address.
		if (r.value.base !== f.base) redirect(303, familyHref(r.value.base, keepOf(url)));
		return { done: m.edit_family_saved() };
	},
	remove: async ({ params, url }) => {
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { error: errorText(fam.error) });
		const r = await catalog.families.remove(fam.value.id);
		if (!r.ok) return fail(400, { error: errorText(r.error) });
		redirect(303, familiesHref(keepOf(url)));
	},
};

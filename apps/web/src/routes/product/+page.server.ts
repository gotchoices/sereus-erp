/** FamilyList (design/generated/web/screens/FamilyList.md). */
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { FamilyFilter, FamilyStatus } from '@wyatt/core/catalog';
import { backendFor } from '$lib/server/data';
import { errorText, familyCreateError } from '$lib/errors';
import { draftHref } from '$lib/links';

export const load: PageServerLoad = async ({ url }) => {
	const { catalog } = await backendFor(url);
	const text = url.searchParams.get('q') ?? '';
	const classPrefix = url.searchParams.get('class') ?? '';
	const status = url.searchParams.get('status') ?? 'active';
	// From Units, classes and operations: the families counted in one unit.
	const unitCode = url.searchParams.get('unit') ?? '';
	const filter: FamilyFilter = {};
	if (text) filter.text = text;
	if (classPrefix) filter.classPrefix = classPrefix;
	if (status !== 'all') filter.status = status as FamilyStatus;

	const [families, classes, units, all, parts] = await Promise.all([
		catalog.families.list(filter), catalog.classes.list(), catalog.units.list(), catalog.families.list(), catalog.parts.list(),
	]);
	const base = { classes: [], units: [], families: [], partCounts: {} as Record<string, number>, total: 0, openNew: false, filter: { text, classPrefix, status, unitCode } };
	const failed = [families, classes, units, all].find((r) => !r.ok);
	if (failed && !failed.ok) return { ...base, error: errorText(failed.error) };
	const partCounts: Record<string, number> = {};
	for (const p of parts.ok ? parts.value : []) partCounts[p.familyId] = (partCounts[p.familyId] ?? 0) + 1;
	return {
		...base,
		error: null,
		families: families.ok ? families.value.filter((f) => !unitCode || f.unitCode === unitCode) : [],
		classes: classes.ok ? classes.value : [],
		units: units.ok ? units.value : [],
		total: all.ok ? all.value.length : 0,
		partCounts,
		openNew: url.searchParams.has('new'),
	};
};

export const actions: Actions = {
	create: async ({ request, url }) => {
		const form = await request.formData();
		const input = {
			base: String(form.get('base') ?? '').trim(),
			unitCode: String(form.get('unitCode') ?? ''),
			description: String(form.get('description') ?? '').trim(),
		};
		const { catalog } = await backendFor(url);
		const r = await catalog.families.create(input);
		if (!r.ok) {
			const classes = await catalog.classes.list();
			return fail(400, { error: familyCreateError(r.error, input, classes.ok ? classes.value : []), values: input });
		}
		const keep = url.searchParams.get('variant');
		// A new family opens on its draft, which says what to add first (product-01 step 4).
		redirect(303, draftHref(r.value.base, keep ? `variant=${keep}` : ''));
	},
};

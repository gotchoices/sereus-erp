/** VersionView (design/generated/web/screens/VersionView.md). */
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { MinorChange } from '@wyatt/core/catalog';
import { backendFor } from '$lib/server/data';
import { componentsOf } from '$lib/server/params';
import { machineNames } from '$lib/server/people';
import { errorText } from '$lib/errors';
import { draftHref } from '$lib/links';
import { m } from '$lib/i18n';

export const load: PageServerLoad = async ({ params, url }) => {
	const { catalog, status } = await backendFor(url);
	const family = await catalog.families.get(params.base);
	if (!family.ok) error(family.error.kind === 'not-found' ? 404 : 503, family.error.kind === 'not-found' ? m.family_not_found({ base: params.base }) : errorText(family.error));
	const ver = Number(params.ver);
	const minorParam = url.searchParams.get('minor');
	const v = await catalog.versions.get(family.value.id, ver, minorParam === null ? {} : { asOfMinor: Number(minorParam) });
	if (!v.ok) error(v.error.kind === 'not-found' ? 404 : 503, v.error.kind === 'not-found' ? m.version_not_found({ base: family.value.base, ver }) : errorText(v.error));
	if (v.value.state === 'draft') redirect(307, draftHref(family.value.base, url.searchParams.get('variant') ? `variant=${url.searchParams.get('variant')}` : ''));
	const [operations, components, names] = await Promise.all([catalog.operations.list(), componentsOf(catalog, v.value), machineNames(catalog, status)]);
	return {
		family: family.value,
		version: v.value,
		components,
		operations: Object.fromEntries((operations.ok ? operations.value : []).map((o) => [o.code, o.description])),
		names,
	};
};

export const actions: Actions = {
	revise: async ({ params, request, url }) => {
		const form = await request.formData();
		let change: MinorChange;
		try {
			change = JSON.parse(String(form.get('change') ?? ''));
		} catch {
			return fail(400, { error: m.revise_unreadable() });
		}
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { error: errorText(fam.error) });
		const r = await catalog.versions.revise(fam.value.id, Number(params.ver), change);
		if (!r.ok) return fail(400, { error: errorText(r.error) });
		return { minor: r.value };
	},
	startDraft: async ({ params, url }) => {
		const { catalog } = await backendFor(url);
		const fam = await catalog.families.get(params.base);
		if (!fam.ok) return fail(404, { error: errorText(fam.error) });
		const r = await catalog.versions.startDraft(fam.value.id);
		if (!r.ok) return fail(400, { error: errorText(r.error) });
		redirect(303, draftHref(fam.value.base, url.searchParams.get('variant') ? `variant=${url.searchParams.get('variant')}` : ''));
	},
};

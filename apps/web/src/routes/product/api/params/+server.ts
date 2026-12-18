/**
 * A family's current-version parameters, unit and description: for labeling BOM line inputs
 * (DraftEditor) and approving parts (ApprovePart).
 */
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { backendFor } from '$lib/server/data';
import { errorText } from '$lib/errors';
import { m } from '$lib/i18n';

export const GET: RequestHandler = async ({ url }) => {
	const base = url.searchParams.get('base') ?? '';
	const { catalog } = await backendFor(url);
	const fam = await catalog.families.get(base);
	if (!fam.ok) return json({ ok: false, error: fam.error.kind === 'not-found' ? m.api_no_family({ base }) : errorText(fam.error), parameters: [] }, { status: 404 });
	if (fam.value.currentVer === null) return json({ ok: false, error: m.api_not_released({ base }), parameters: [] }, { status: 404 });
	const v = await catalog.versions.get(fam.value.id);
	if (!v.ok) return json({ ok: false, error: errorText(v.error), parameters: [] }, { status: 503 });
	return json({ ok: true, ver: v.value.ver, unitCode: fam.value.unitCode, description: fam.value.description, parameters: v.value.parameters });
};

/**
 * The agent tools (domain/mcp.md §2): one per action the screens offer, on the same model
 * operations, with the same refusals in the same words. Each names the screen actions it
 * matches (`<route>?/<action>`, the route as under src/routes), so `scripts/check-mcp-parity.mjs`
 * can fail when a screen gains an action without a tool. Reads name the screen they mirror.
 *
 * Descriptions are messages (messages/en/mcp.json): `mcp_tool_<name>`, and `mcp_f_<field>` for
 * fields.
 */
import { z } from 'zod';
import type {
	BomLineDef, CatalogModel, ClassKind, Dimension, DocumentDef, DraftDefinition, Family, FamilyPatch, FamilyStatus,
	MinorChange, NoteDef, ParameterDef, Part, PartFields, PartRef, PartStatus, ProcessDef, Tracking, Version,
} from '@wyatt/core/catalog';
import type { CoreError } from '@wyatt/core';
import { parseScaled } from '@wyatt/domain';
import { errorText, familyCreateError } from '$lib/errors';
import { definitionOf, normalized } from '$lib/draft';
import { msg } from '$lib/i18n';
import { pattern, valueMeanings, type ParamInfo } from '$lib/partname';
import { componentsOf } from '../params';
import { searchCatalog } from '../search';
import { glossarySections } from '$lib/glossary-index';
import { glossaryText, guideText, summaryText, termText } from './texts';

export interface ToolContext {
	catalog: CatalogModel;
}

export interface ToolDef {
	name: string;
	/** Screen actions this tool matches, `<route>?/<action>`. */
	actions: string[];
	/** For reads: the screen it mirrors. */
	screen?: string;
	readOnly: boolean;
	/** A change that cannot be undone. */
	destructive?: boolean;
	input: z.ZodRawShape;
	run(ctx: ToolContext, args: Record<string, unknown>): Promise<unknown>;
}

/** A refusal, in the words the app shows. */
export class Refusal extends Error {}
const refuse = (e: CoreError | string): never => {
	throw new Refusal(typeof e === 'string' ? e : errorText(e));
};
const must = <T>(r: { ok: true; value: T } | { ok: false; error: CoreError }): T => (r.ok ? r.value : refuse(r.error));

const f = (key: string) => msg(`mcp_f_${key}`);

// ── Views: what a screen shows, as data ─────────────────────────────────────────

function paramInfo(v: Pick<Version, 'parameters'> | null): ParamInfo[] {
	return (v?.parameters ?? []).map(({ var: name, type, unitCode, description, allowed }) => ({ var: name, type, unitCode, description, allowed }));
}

function partView(p: Part, parameters: ParamInfo[]) {
	return {
		id: p.id,
		partname: p.partname,
		partNumber: p.pnum,
		family: p.base,
		status: p.status,
		tracking: p.tracking,
		values: valueMeanings(p.params, parameters).map((v) => ({ parameter: v.var, meaning: v.description, value: v.text })),
	};
}

function definitionView(v: Version, components: Record<string, { unitCode: string; description: string }>) {
	const { familyId: _f, notes, documents, ...rest } = v;
	return {
		...rest,
		partnamePattern: null as string | null,
		lines: v.lines.map((l) => ({ ...l, componentUnit: components[l.component]?.unitCode ?? null, componentDescription: components[l.component]?.description ?? null })),
		notes,
		documents,
	};
}

async function familyView(catalog: CatalogModel, fam: Family) {
	const shownVer = fam.currentVer ?? fam.draftVer;
	const [versions, parts, usedIn, shown] = await Promise.all([
		catalog.versions.list(fam.id), catalog.parts.list({ familyId: fam.id }), catalog.families.whereUsed(fam.base),
		shownVer === null ? Promise.resolve(null) : catalog.versions.get(fam.id, shownVer),
	]);
	const def = shown?.ok ? shown.value : null;
	const components = await componentsOf(catalog, def);
	const params = paramInfo(def);
	const definition = def ? { ...definitionView(def, components), partnamePattern: pattern(fam.base, def.parameters) } : null;
	return {
		family: fam,
		definitionShown: def ? (fam.currentVer !== null ? `version ${def.ver} (current)` : `draft version ${def.ver} (not released)`) : null,
		definition,
		parts: (parts.ok ? parts.value : []).map((p) => partView(p, params)),
		usedIn: usedIn.ok ? usedIn.value.map(({ base, ver, state, qty, childParams }) => ({ family: base, version: ver, state, qty, values: childParams })) : [],
		versions: versions.ok ? versions.value : [],
	};
}

async function familyOf(catalog: CatalogModel, base: string): Promise<Family> {
	return must(await catalog.families.get(base));
}

async function partOf(catalog: CatalogModel, ref: string): Promise<{ part: Part; parameters: ParamInfo[] }> {
	const r: PartRef = /^\d+$/.test(ref) ? { pnum: Number(ref) } : ref.includes(':') ? { partname: ref } : { id: ref };
	const part = must(await catalog.parts.get(r));
	const fam = must(await catalog.families.get(part.familyId));
	const ver = fam.currentVer ?? fam.draftVer;
	const v = ver === null ? null : await catalog.versions.get(fam.id, ver);
	return { part, parameters: paramInfo(v?.ok ? v.value : null) };
}

// ── Draft input: forgiving shapes, filled in to the model's definitions ─────────

const parameterIn = z.object({
	var: z.string().describe(f('param_var')),
	type: z.enum(['num', 'enum', 'str']).describe(f('param_type')),
	unitCode: z.string().nullish().describe(f('param_unit')),
	description: z.string().optional().describe(f('param_description')),
	defaultValue: z.string().nullish().describe(f('param_default')),
	min: z.number().nullish(),
	max: z.number().nullish(),
	allowed: z.array(z.object({ value: z.string(), description: z.string().optional() })).optional().describe(f('param_allowed')),
});
const lineIn = z.object({
	component: z.string().describe(f('line_component')),
	childParams: z.array(z.string()).optional().describe(f('line_values')),
	qty: z.string().describe(f('line_qty')),
	when: z.string().nullish().describe(f('line_when')),
	processIdx: z.number().int().nullish().describe(f('line_step')),
	comment: z.string().nullish(),
	script: z.string().nullish(),
	childVer: z.number().int().nullish(),
});
const processIn = z.object({
	idx: z.number().int().describe(f('step_idx')),
	operationCode: z.string().describe(f('step_operation')),
	nextIdx: z.number().int().nullish().describe(f('step_next')),
	description: z.string().nullish(),
	setupTime: z.string().nullish().describe(f('step_time')),
	laborPerUnit: z.string().nullish().describe(f('step_time')),
	machinePerUnit: z.string().nullish().describe(f('step_time')),
});
const measureIn = z.union([
	z.object({ name: z.string(), units: z.string(), nominal: z.number().nullish(), min: z.number().nullish(), max: z.number().nullish() }),
	z.object({ name: z.string(), passfail: z.literal(true) }),
]);
const noteIn = z.object({
	id: z.string().optional(),
	processIdx: z.number().int().describe(f('note_step')),
	type: z.enum(['step', 'fig', 'qc']).describe(f('note_type')),
	body: z.string(),
	documentId: z.string().nullish(),
	measure: measureIn.nullish().describe(f('note_measure')),
});
const documentIn = z.object({ id: z.string().optional(), kind: z.string().describe(f('doc_kind')), name: z.string(), contentRef: z.string().describe(f('doc_ref')) });

const toParameter = (p: z.infer<typeof parameterIn>, i: number): ParameterDef => ({
	pos: i + 1, var: p.var, type: p.type, unitCode: p.unitCode ?? null, description: p.description ?? '', defaultValue: p.defaultValue ?? null,
	min: p.min ?? null, max: p.max ?? null, allowed: (p.allowed ?? []).map((a) => ({ value: a.value, description: a.description ?? '' })),
});
const toLine = (l: z.infer<typeof lineIn>, i: number): BomLineDef => ({
	pos: i + 1, component: l.component, childParams: l.childParams ?? [], qty: l.qty, when: l.when ?? null, script: l.script ?? null,
	processIdx: l.processIdx ?? null, childVer: l.childVer ?? null, comment: l.comment ?? null,
});
const toProcess = (p: z.infer<typeof processIn>): ProcessDef => ({
	idx: p.idx, operationCode: p.operationCode, nextIdx: p.nextIdx ?? null, description: p.description ?? null,
	setupTime: p.setupTime ?? null, laborPerUnit: p.laborPerUnit ?? null, machinePerUnit: p.machinePerUnit ?? null,
});
const toNote = (n: z.infer<typeof noteIn>): NoteDef => ({
	...(n.id ? { id: n.id } : {}), processIdx: n.processIdx, seq: 0, type: n.type, body: n.body, documentId: n.documentId ?? null,
	measure: (n.measure ? ('passfail' in n.measure ? n.measure : { ...n.measure, nominal: n.measure.nominal ?? null, min: n.measure.min ?? null, max: n.measure.max ?? null }) : null) as NoteDef['measure'],
});

// ── The tools ───────────────────────────────────────────────────────────────────

const FAMILY = '/product/families/[base]';

export const TOOLS: ToolDef[] = [
	{
		// The Guide as a tool too: not every client can read MCP resources (domain/mcp.md §2).
		name: 'guide_read', actions: [], screen: '/guide', readOnly: true,
		input: { topic: z.string().optional().describe(f('topic')) },
		async run({ catalog }, a) {
			const topic = String(a.topic ?? 'guide');
			if (topic === 'guide') return guideText();
			if (topic === 'glossary') return glossaryText();
			if (topic === 'summary') return summaryText(catalog);
			if (glossarySections.some((s) => (s.terms as readonly string[]).includes(topic))) return termText(topic);
			return refuse(msg('mcp_no_topic', { topic }));
		},
	},
	{
		name: 'catalog_search', actions: [], screen: '/product/search', readOnly: true,
		input: { query: z.string().describe(f('query')) },
		async run({ catalog }, a) {
			const r = await searchCatalog(catalog, String(a.query));
			if (r.kind === 'error') refuse(r.error);
			if (r.kind === 'part') {
				const { parameters } = await partOf(catalog, r.part.id);
				return { found: 'part', part: partView(r.part, parameters) };
			}
			if (r.kind === 'family') return { found: 'family', family: r.family };
			if (r.kind !== 'list') return null;
			return {
				found: 'list', families: r.families, parts: r.parts.map((p) => partView(p, r.params[p.familyId] ?? [])),
				configuration: r.configuration, more: r.more,
			};
		},
	},
	{
		name: 'family_list', actions: [], screen: '/product', readOnly: true,
		input: {
			text: z.string().optional().describe(f('family_text')),
			classPrefix: z.string().optional(),
			status: z.enum(['active', 'restricted', 'obsolete', 'all']).optional().describe(f('family_status_filter')),
			unitCode: z.string().optional(),
		},
		async run({ catalog }, a) {
			const status = (a.status as string | undefined) ?? 'active';
			const list = must(await catalog.families.list({
				...(a.text ? { text: String(a.text) } : {}), ...(a.classPrefix ? { classPrefix: String(a.classPrefix) } : {}),
				...(status !== 'all' ? { status: status as FamilyStatus } : {}),
			}));
			return list.filter((x) => !a.unitCode || x.unitCode === a.unitCode);
		},
	},
	{
		name: 'family_get', actions: [], screen: FAMILY, readOnly: true,
		input: { base: z.string().describe(f('base')) },
		async run({ catalog }, a) {
			return familyView(catalog, await familyOf(catalog, String(a.base)));
		},
	},
	{
		name: 'family_create', actions: ['/product?/create'], readOnly: false,
		input: {
			base: z.string().describe(f('new_base')),
			unitCode: z.string().describe(f('unit')),
			description: z.string().describe(f('description')),
		},
		async run({ catalog }, a) {
			const input = { base: String(a.base).trim(), unitCode: String(a.unitCode), description: String(a.description).trim() };
			const r = await catalog.families.create(input);
			if (!r.ok) {
				const classes = await catalog.classes.list();
				refuse(familyCreateError(r.error, input, classes.ok ? classes.value : []));
			}
			return { family: r.ok ? r.value : null, next: msg('mcp_next_after_create') };
		},
	},
	{
		name: 'family_update', actions: [`${FAMILY}?/update`], readOnly: false,
		input: {
			base: z.string().describe(f('base')),
			newBase: z.string().optional().describe(f('new_name')),
			unitCode: z.string().optional().describe(f('new_unit')),
			description: z.string().optional(),
			status: z.enum(['active', 'restricted', 'obsolete']).optional(),
			versionStrict: z.boolean().optional(),
		},
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const patch: FamilyPatch = {};
			if (a.description !== undefined) patch.description = String(a.description);
			if (a.status !== undefined) patch.status = a.status as FamilyStatus;
			if (a.versionStrict !== undefined) patch.versionStrict = Boolean(a.versionStrict);
			if (a.newBase !== undefined && a.newBase !== fam.base) patch.base = String(a.newBase);
			if (a.unitCode !== undefined && a.unitCode !== fam.unitCode) patch.unitCode = String(a.unitCode);
			if ((patch.base || patch.unitCode) && fam.currentVer !== null) refuse(patch.base ? msg('rule_FamilyBaseFixed') : msg('edit_family_unit_fixed'));
			return must(await catalog.families.update(fam.id, patch));
		},
	},
	{
		name: 'family_delete', actions: [`${FAMILY}?/remove`], readOnly: false, destructive: true,
		input: { base: z.string().describe(f('base')) },
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			must(await catalog.families.remove(fam.id));
			return { deleted: fam.base };
		},
	},
	{
		name: 'draft_start', actions: [`${FAMILY}?/startDraft`, `${FAMILY}/v/[ver]?/startDraft`], readOnly: false,
		input: { base: z.string().describe(f('base')) },
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const ver = must(await catalog.versions.startDraft(fam.id));
			return { family: fam.base, draftVersion: ver };
		},
	},
	{
		name: 'draft_save', actions: [`${FAMILY}/draft?/save`], readOnly: false,
		input: {
			base: z.string().describe(f('base')),
			spec: z.string().nullish(),
			parameters: z.array(parameterIn).optional().describe(f('parameters')),
			lines: z.array(lineIn).optional().describe(f('lines')),
			processes: z.array(processIn).optional().describe(f('processes')),
			notes: z.array(noteIn).optional().describe(f('notes')),
			documents: z.array(documentIn).optional(),
			explodeDefault: z.enum(['none', 'to_part', 'one_level', 'full']).optional(),
			familyScript: z.string().nullish(),
			priceFormula: z.string().nullish(),
			compatNotes: z.string().nullish(),
		},
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			if (fam.draftVer === null) refuse(msg('rule_NoDraft'));
			const current = must(await catalog.versions.get(fam.id, fam.draftVer!));
			const def: DraftDefinition = definitionOf(current);
			const given = a as Record<string, unknown>;
			for (const k of ['spec', 'familyScript', 'priceFormula', 'compatNotes'] as const) if (k in given) def[k] = (given[k] as string | null | undefined) ?? null;
			if (given.explodeDefault) def.explodeDefault = given.explodeDefault as DraftDefinition['explodeDefault'];
			if (given.parameters) def.parameters = (given.parameters as z.infer<typeof parameterIn>[]).map(toParameter);
			if (given.lines) def.lines = (given.lines as z.infer<typeof lineIn>[]).map(toLine);
			if (given.processes) def.processes = (given.processes as z.infer<typeof processIn>[]).map(toProcess);
			if (given.notes) def.notes = (given.notes as z.infer<typeof noteIn>[]).map(toNote);
			if (given.documents) def.documents = given.documents as DocumentDef[];
			const saved = must(await catalog.versions.saveDraft(fam.id, normalized(def)));
			const components = await componentsOf(catalog, saved);
			const vars = new Set(saved.parameters.map((p) => p.var));
			const warnings = saved.lines.flatMap((l) => {
				const unknown = [...new Set([...l.childParams, l.qty, l.when ?? ''].flatMap((e) => [...e.matchAll(/[A-Za-z_][A-Za-z0-9_]*(?!\s*\()/g)].map((x) => x[0])))].filter((x) => !vars.has(x));
				return unknown.length ? [msg('mcp_warn_unknown_names', { line: l.pos, names: unknown.join(', ') })] : [];
			});
			return { saved: { ...definitionView(saved, components), partnamePattern: pattern(fam.base, saved.parameters) }, warnings, next: msg('mcp_next_after_save') };
		},
	},
	{
		name: 'draft_discard', actions: [`${FAMILY}?/discardDraft`], readOnly: false, destructive: true,
		input: { base: z.string().describe(f('base')) },
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			must(await catalog.versions.discardDraft(fam.id));
			return { discarded: fam.draftVer };
		},
	},
	{
		name: 'version_get', actions: [], screen: `${FAMILY}/v/[ver]`, readOnly: true,
		input: {
			base: z.string().describe(f('base')),
			ver: z.number().int().optional().describe(f('ver')),
			minor: z.number().int().optional().describe(f('minor')),
		},
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const ver = (a.ver as number | undefined) ?? fam.currentVer ?? fam.draftVer;
			if (ver === null) refuse(msg('mcp_no_versions', { base: fam.base }));
			const v = must(await catalog.versions.get(fam.id, ver!, a.minor !== undefined ? { asOfMinor: Number(a.minor) } : {}));
			return { ...definitionView(v, await componentsOf(catalog, v)), partnamePattern: pattern(fam.base, v.parameters), current: fam.currentVer === v.ver };
		},
	},
	{
		name: 'version_release', actions: [`${FAMILY}/draft?/release`], readOnly: false, destructive: true,
		input: {
			base: z.string().describe(f('base')),
			changeSummary: z.string().describe(f('change_summary')),
			interchangeable: z.boolean().optional().describe(f('interchangeable')),
			compatNotes: z.string().nullish(),
		},
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const v = must(await catalog.versions.release(fam.id, {
				changeSummary: String(a.changeSummary),
				...(a.interchangeable !== undefined ? { interchangeable: Boolean(a.interchangeable) } : {}),
				compatNotes: (a.compatNotes as string | null | undefined) ?? null,
			}));
			return { released: `${fam.base}.${v.ver}`, next: msg('mcp_next_after_release') };
		},
	},
	{
		name: 'version_revise', actions: [`${FAMILY}/v/[ver]?/revise`], readOnly: false,
		input: {
			base: z.string().describe(f('base')),
			ver: z.number().int().describe(f('ver')),
			summary: z.string().describe(f('revise_summary')),
			notes: z.object({ add: z.array(noteIn).optional(), replace: z.array(noteIn).optional(), remove: z.array(z.string()).optional() }).optional().describe(f('revise_notes')),
			documents: z.object({ add: z.array(documentIn).optional(), replace: z.array(documentIn).optional(), remove: z.array(z.string()).optional() }).optional(),
			processTimes: z.array(z.object({ idx: z.number().int(), setupTime: z.string().nullish(), laborPerUnit: z.string().nullish(), machinePerUnit: z.string().nullish() })).optional(),
		},
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const n = a.notes as { add?: z.infer<typeof noteIn>[]; replace?: z.infer<typeof noteIn>[]; remove?: string[] } | undefined;
			const change: MinorChange = {
				summary: String(a.summary),
				...(n ? { notes: { add: (n.add ?? []).map(toNote), replace: (n.replace ?? []).map(toNote) as Array<NoteDef & { id: string }>, remove: n.remove ?? [] } } : {}),
				...(a.documents ? { documents: a.documents as MinorChange['documents'] } : {}),
				...(a.processTimes ? { processTimes: a.processTimes as MinorChange['processTimes'] } : {}),
			};
			const minor = must(await catalog.versions.revise(fam.id, Number(a.ver), change));
			return { revised: `${fam.base}.${a.ver}.${minor}` };
		},
	},
	{
		name: 'part_list', actions: [], screen: '/product/parts', readOnly: true,
		input: {
			text: z.string().optional().describe(f('part_text')),
			family: z.string().optional().describe(f('base')),
			status: z.enum(['proposed', 'active', 'restricted', 'obsolete']).optional(),
		},
		async run({ catalog }, a) {
			const fam = a.family ? await familyOf(catalog, String(a.family)) : null;
			const parts = must(await catalog.parts.list({ ...(fam ? { familyId: fam.id } : {}), ...(a.status ? { status: a.status as PartStatus } : {}) }));
			const t = String(a.text ?? '').toLowerCase();
			const shown = parts.filter((p) => !t || p.partname.toLowerCase().includes(t) || String(p.pnum ?? '') === t);
			const params: Record<string, ParamInfo[]> = {};
			for (const id of new Set(shown.map((p) => p.familyId))) {
				const ff = await catalog.families.get(id);
				const ver = ff.ok ? (ff.value.currentVer ?? ff.value.draftVer) : null;
				const v = ff.ok && ver !== null ? await catalog.versions.get(id, ver) : null;
				params[id] = paramInfo(v?.ok ? v.value : null);
			}
			return shown.map((p) => partView(p, params[p.familyId] ?? []));
		},
	},
	{
		name: 'part_get', actions: [], screen: '/product/parts/[ref]', readOnly: true,
		input: { part: z.string().describe(f('part')) },
		async run({ catalog }, a) {
			const { part, parameters } = await partOf(catalog, String(a.part));
			const { id: _i, pnum: _p, familyId: _f, base: _b, params: _v, partname: _n, ...fields } = part;
			return { ...partView(part, parameters), fields };
		},
	},
	{
		name: 'part_check', actions: [], screen: '/product/search', readOnly: true,
		input: { base: z.string().describe(f('base')), values: z.array(z.string()).describe(f('values')) },
		async run({ catalog }, a) {
			const fam = await familyOf(catalog, String(a.base));
			const values = must(await catalog.parts.canonical(fam.base, (a.values as string[]).map(String)));
			const v = fam.currentVer === null ? null : await catalog.versions.get(fam.id, fam.currentVer);
			const partname = `${fam.base}(${values.join(',')})`;
			const existing = await catalog.parts.get({ partname });
			return {
				partname, approved: existing.ok,
				values: valueMeanings(values, paramInfo(v?.ok ? v.value : null)).map((x) => ({ parameter: x.var, meaning: x.description, value: x.text })),
			};
		},
	},
	{
		name: 'part_approve', actions: [`${FAMILY}?/approve`, '/product/parts?/approve'], readOnly: false,
		input: {
			base: z.string().optional().describe(f('base')),
			values: z.array(z.string()).optional().describe(f('values')),
			partname: z.string().optional().describe(f('partname')),
		},
		async run({ catalog }, a) {
			let base = a.base as string | undefined;
			let values = a.values as string[] | undefined;
			if (a.partname) {
				const m = /^([^(\s]+)\s*(?:\((.*)\))?$/.exec(String(a.partname).trim());
				if (!m) refuse(msg('approve_paste_bad'));
				base = m![1]!;
				values = m![2] === undefined || m![2] === '' ? [] : m![2].split(',').map((s) => s.trim());
			}
			if (!base) refuse(msg('mcp_need_family'));
			const part = must(await catalog.parts.create(base!, values ?? []));
			const { parameters } = await partOf(catalog, part.id);
			return { approved: partView(part, parameters), next: msg('mcp_next_after_approve') };
		},
	},
	{
		name: 'part_number', actions: ['/product/parts/[ref]?/number'], readOnly: false, destructive: true,
		input: { part: z.string().describe(f('part')) },
		async run({ catalog }, a) {
			const { part } = await partOf(catalog, String(a.part));
			const r = must(await catalog.parts.number({ id: part.id }));
			return { partname: r.partname, partNumber: r.pnum };
		},
	},
	{
		name: 'part_update', actions: ['/product/parts/[ref]?/save'], readOnly: false,
		input: {
			part: z.string().describe(f('part')),
			status: z.enum(['proposed', 'active', 'restricted', 'obsolete']).optional(),
			tracking: z.enum(['none', 'run', 'serial']).optional(),
			minLevel: z.string().nullish().describe(f('stock_qty')),
			targetLevel: z.string().nullish().describe(f('stock_qty')),
			minBuy: z.string().nullish().describe(f('stock_qty')),
			shelfLifeDays: z.number().int().nullish(),
			weight: z.number().int().nullish().describe(f('weight')),
			length: z.number().int().nullish().describe(f('size')),
			width: z.number().int().nullish().describe(f('size')),
			height: z.number().int().nullish().describe(f('size')),
			stackFactor: z.number().int().nullish(),
			comment: z.string().nullish(),
		},
		async run({ catalog }, a) {
			const { part } = await partOf(catalog, String(a.part));
			const fam = must(await catalog.families.get(part.familyId));
			const units = must(await catalog.units.list());
			const scale = units.find((u) => u.code === fam.unitCode)?.scale ?? 0;
			const patch: Partial<PartFields> = {};
			const given = a as Record<string, unknown>;
			if (given.status) patch.status = given.status as PartStatus;
			if (given.tracking) patch.tracking = given.tracking as Tracking;
			for (const k of ['minLevel', 'targetLevel', 'minBuy'] as const) {
				if (!(k in given)) continue;
				const s = given[k];
				try {
					patch[k] = s === null || s === undefined || s === '' ? null : parseScaled(String(s), scale);
				} catch (e) {
					refuse((e as Error).message);
				}
			}
			for (const k of ['shelfLifeDays', 'weight', 'length', 'width', 'height', 'stackFactor'] as const) if (k in given) patch[k] = (given[k] as number | null) ?? null;
			if ('comment' in given) patch.comment = (given.comment as string | null) ?? null;
			const r = must(await catalog.parts.update(part.id, patch));
			return { updated: r.partname };
		},
	},
	{
		name: 'reference_get', actions: [], screen: '/product/reference', readOnly: true,
		input: {},
		async run({ catalog }) {
			const [units, classes, operations, usage] = await Promise.all([catalog.units.list(), catalog.classes.list(), catalog.operations.list(), catalog.usage()]);
			return { units: must(units), classes: must(classes), operations: must(operations), usage: must(usage) };
		},
	},
	{
		name: 'unit_put', actions: ['/product/reference?/unit'], readOnly: false,
		input: {
			code: z.string().describe(f('unit_code')),
			name: z.string(),
			dimension: z.enum(['count', 'length', 'area', 'volume', 'mass', 'time']),
			scale: z.number().int().min(0).max(9).describe(f('unit_scale')),
			factorNum: z.number().int().nullish().describe(f('unit_factor')),
			factorDen: z.number().int().nullish().describe(f('unit_factor')),
		},
		async run({ catalog }, a) {
			return must(await catalog.units.put({
				code: String(a.code), name: String(a.name), dimension: a.dimension as Dimension, scale: Number(a.scale),
				factorNum: (a.factorNum as number | null | undefined) ?? null, factorDen: (a.factorDen as number | null | undefined) ?? null,
			}));
		},
	},
	{
		name: 'class_put', actions: ['/product/reference?/class'], readOnly: false,
		input: {
			prefix: z.string().describe(f('class_prefix')),
			name: z.string(),
			kind: z.enum(['part', 'package', 'custom']).describe(f('class_kind')),
			storageNotes: z.string().nullish(),
		},
		async run({ catalog }, a) {
			return must(await catalog.classes.put({
				prefix: String(a.prefix), name: String(a.name), kind: a.kind as ClassKind,
				storageNotes: (a.storageNotes as string | null | undefined) ?? null, defaultLocationType: null,
			}));
		},
	},
	{
		name: 'operation_put', actions: ['/product/reference?/operation'], readOnly: false,
		input: { code: z.string().describe(f('op_code')), description: z.string() },
		async run({ catalog }, a) {
			return must(await catalog.operations.put({ code: String(a.code), description: String(a.description) }));
		},
	},
];

/**
 * Screen actions deliberately without a tool, and why (domain/mcp.md §3, Q48). The parity
 * check accepts these.
 */
export const NOT_FOR_AGENTS: Record<string, string> = {
	'/settings': 'mcp_excluded_settings',
	'/setup': 'mcp_excluded_setup',
};

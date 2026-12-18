/**
 * Differences between two definitions, in words, for the Release dialog
 * (design/generated/web/screens/VersionView.md). Lines and parameters are matched by
 * position, steps by number, notes and documents by content.
 */
import type { BomLineDef, DraftDefinition, ParameterDef, ProcessDef } from '@wyatt/core/catalog';
import { m } from '$lib/i18n';
import { explodeDefault, paramType } from '$lib/words';

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const paramText = (p: ParameterDef) => `${p.var} (${paramType(p.type)}${p.unitCode ? `, ${p.unitCode}` : ''})`;
const lineText = (l: BomLineDef) => `${l.component}${l.childParams.length ? `(${l.childParams.join(', ')})` : ''} × ${l.qty}${l.when ? ` [${l.when}]` : ''}`;
const stepText = (p: ProcessDef) => m.diff_step({ idx: p.idx, op: p.operationCode });

export function changes(from: DraftDefinition, to: DraftDefinition): string[] {
	const out: string[] = [];
	if ((from.spec ?? '') !== (to.spec ?? '')) out.push(m.diff_spec());
	if ((from.familyScript ?? '') !== (to.familyScript ?? '')) out.push(m.diff_script());
	if ((from.priceFormula ?? '') !== (to.priceFormula ?? '')) out.push(m.diff_price());
	if (from.explodeDefault !== to.explodeDefault) out.push(m.diff_explode({ from: explodeDefault(from.explodeDefault), to: explodeDefault(to.explodeDefault) }));

	const n = Math.max(from.parameters.length, to.parameters.length);
	for (let i = 0; i < n; i++) {
		const a = from.parameters[i], b = to.parameters[i];
		if (!a && b) out.push(m.diff_param_added({ p: paramText(b) }));
		else if (a && !b) out.push(m.diff_param_removed({ p: paramText(a) }));
		else if (a && b && !same(a, b)) out.push(a.var === b.var ? m.diff_param_changed({ v: b.var }) : m.diff_param_replaced({ n: i + 1, from: paramText(a), to: paramText(b) }));
	}
	if (from.parameters.length !== to.parameters.length || from.parameters.some((p, i) => to.parameters[i]?.var !== p.var)) {
		out.push(m.diff_partnames({ from: from.parameters.map((p) => p.var).join(','), to: to.parameters.map((p) => p.var).join(',') }));
	}

	const nLines = Math.max(from.lines.length, to.lines.length);
	for (let i = 0; i < nLines; i++) {
		const a = from.lines[i], b = to.lines[i];
		if (!a && b) out.push(m.diff_line_added({ n: i + 1, line: lineText(b) }));
		else if (a && !b) out.push(m.diff_line_removed({ n: i + 1, line: lineText(a) }));
		else if (a && b && !same(a, b)) out.push(m.diff_line_changed({ n: i + 1, from: lineText(a), to: lineText(b) }));
	}

	const steps = new Set([...from.processes, ...to.processes].map((p) => p.idx));
	for (const idx of [...steps].sort((x, y) => x - y)) {
		const a = from.processes.find((p) => p.idx === idx), b = to.processes.find((p) => p.idx === idx);
		if (!a && b) out.push(m.diff_step_added({ step: stepText(b) }));
		else if (a && !b) out.push(m.diff_step_removed({ step: stepText(a) }));
		else if (a && b && !same(a, b)) out.push(m.diff_step_changed({ step: stepText(b) }));
	}

	const noteKey = (x: { processIdx: number; type: string; body: string; measure: unknown }) => JSON.stringify([x.processIdx, x.type, x.body, x.measure]);
	const fromNotes = new Set(from.notes.map(noteKey)), toNotes = new Set(to.notes.map(noteKey));
	const notesAdded = to.notes.filter((x) => !fromNotes.has(noteKey(x))).length;
	const notesRemoved = from.notes.filter((x) => !toNotes.has(noteKey(x))).length;
	if (notesAdded || notesRemoved) out.push(m.diff_notes({ added: notesAdded, removed: notesRemoved }));

	const docKey = (d: { kind: string; name: string; contentRef: string }) => JSON.stringify([d.kind, d.name, d.contentRef]);
	const fromDocs = new Set(from.documents.map(docKey)), toDocs = new Set(to.documents.map(docKey));
	const docsAdded = to.documents.filter((d) => !fromDocs.has(docKey(d))).length;
	const docsRemoved = from.documents.filter((d) => !toDocs.has(docKey(d))).length;
	if (docsAdded || docsRemoved) out.push(m.diff_documents({ added: docsAdded, removed: docsRemoved }));
	return out;
}

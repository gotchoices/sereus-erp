/**
 * What an agent reads to learn the catalog (domain/mcp.md §2): the same words a person reads,
 * from the same messages (the Guide, the glossary), written out as Markdown.
 */
import type { CatalogModel } from '@wyatt/core/catalog';
import { glossarySections } from '$lib/glossary-index';
import { exampleChannel, exampleComponents } from '$lib/guide-example';
import { hasMsg, m, msg } from '$lib/i18n';
import { pattern, valueMeanings } from '$lib/partname';
import { NOT_FOR_AGENTS } from './tools';

const table = (head: string[], rows: string[][]) =>
	[`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');

/** Sent when an agent connects: what WyattERP is, the path, where to read more. */
export function instructions(): string {
	const excluded = Object.values(NOT_FOR_AGENTS).map((k) => `- ${msg(k)}`).join('\n');
	return [m.mcp_instructions(), '', m.mcp_instructions_excluded(), excluded].join('\n');
}

export function termText(id: string): string {
	const ex = hasMsg(`term_${id}_example`) ? `\n\n*${msg(`term_${id}_example`)}*` : '';
	return `**${msg(`term_${id}`)}** (\`${id}\`). ${msg(`term_${id}_text`)}${ex}`;
}

export function glossaryText(): string {
	return glossarySections
		.map((s) => [`## ${msg(`glossary_${s.id}`)}`, ...s.terms.map((t) => termText(t))].join('\n\n'))
		.join('\n\n');
}

/** The Guide as Markdown: the path, the worked example, the terms. */
export function guideText(): string {
	const chan = exampleChannel();
	const comps = exampleComponents();
	const path = [1, 2, 3, 4, 5, 6, 7, 8]
		.map((i) => `${i}. **${msg(`guide_path_${i}_title`)}** ${msg(`guide_path_${i}_text`)}`)
		.join('\n');
	const params = table(
		[m.col_name(), m.col_meaning(), m.col_type(), m.col_unit(), m.col_allowed(), m.col_default()],
		chan.parameters.map((p) => [
			`\`${p.var}\``, p.description, p.type, p.unitCode ?? '',
			p.type === 'enum' ? p.allowed.map((a) => `\`${a.value}\` (${a.description})`).join(', ') : `${p.min ?? ''}–${p.max ?? ''}`,
			p.defaultValue ?? '',
		]),
	);
	const lines = table(
		[m.col_component(), m.draft_col_values(), m.col_qty_per(), m.col_when(), m.col_step(), m.col_comment()],
		chan.lines.map((l) => [`\`${l.component}\``, l.childParams.map((c) => `\`${c}\``).join(', '), `\`${l.qty}\``, l.when ?? m.def_always(), String(l.processIdx ?? ''), l.comment ?? '']),
	);
	const steps = table(
		[m.col_step(), m.col_operation(), m.col_description(), m.col_setup(), m.col_labor()],
		chan.processes.map((p) => [String(p.idx), `\`${p.operationCode}\``, p.description ?? '', p.setupTime ?? '', p.laborPerUnit ?? '']),
	);
	const notes = chan.notes.map((n) => `- ${m.col_step()} ${n.processIdx}, ${n.type}: ${n.body}${n.measure && 'units' in n.measure ? ` (${n.measure.nominal} ${n.measure.units}, ${n.measure.min}–${n.measure.max})` : ''}`).join('\n');
	const part = valueMeanings(['1200', '6', '75'], chan.parameters).map((v) => `${v.var} ${v.text}`).join(' · ');
	return [
		`# ${m.mcp_orientation_heading()}`, instructions(),
		`# ${m.guide_title()}`, m.guide_intro(),
		`## ${m.guide_path_heading()}`, m.guide_path_intro(), path,
		`## ${m.guide_example_heading()}`, m.guide_example_intro(),
		`### ${m.guide_ex_step_components()}`, m.guide_ex_step_components_text(),
		table([m.col_family(), m.col_description(), m.col_unit(), m.def_partnames()], comps.map((c) => [`\`${c.base}\``, c.description, `\`${c.unitCode}\``, `\`${pattern(c.base, c.parameters)}\``])),
		`### ${m.guide_ex_step_family()}`, m.guide_ex_step_family_text(),
		`- ${m.field_name()}: \`a:chan\`\n- ${m.field_unit()}: \`ea\`\n- ${m.field_description()}: ${m.guide_ex_channel()}`,
		`### ${m.guide_ex_step_parameters()}`, m.guide_ex_step_parameters_text(), params,
		`### ${m.guide_ex_step_lines()}`, m.guide_ex_step_lines_text(), lines,
		`### ${m.guide_ex_step_routing()}`, m.guide_ex_step_routing_text(), steps, notes,
		`### ${m.guide_ex_step_release()}`, m.guide_ex_step_release_text(),
		`### ${m.guide_ex_step_approve()}`, m.guide_ex_step_approve_text(), `\`a:chan(1200,6,75)\`: ${part}`, m.guide_ex_step_number_text(),
		`## ${m.mcp_guide_tools_heading()}`, m.mcp_guide_tools(),
		`# ${m.guide_terms_heading()}`, glossaryText(),
	].join('\n\n');
}

/** This catalog at a glance: what it is for, its reference data, its size, what is in progress. */
export async function summaryText(catalog: CatalogModel): Promise<string> {
	const [about, units, classes, operations, families, parts] = await Promise.all([
		catalog.about.get(), catalog.units.list(), catalog.classes.list(), catalog.operations.list(), catalog.families.list(), catalog.parts.list(),
	]);
	const a = about.ok ? about.value : null;
	const fams = families.ok ? families.value : [];
	const drafts = fams.filter((f) => f.draftVer !== null);
	return [
		`# ${a?.name ?? m.mcp_summary_catalog()}`,
		a ? `${a.purpose}${a.company ? ` (${a.company})` : ''}` : '',
		m.mcp_summary_counts({ families: fams.length, parts: parts.ok ? parts.value.length : 0 }),
		`## ${m.ref_units()}`, (units.ok ? units.value : []).map((u) => `- \`${u.code}\` ${u.name} (${u.dimension}, ${u.scale})`).join('\n') || '-',
		`## ${m.ref_classes()}`, (classes.ok ? classes.value : []).map((c) => `- \`${c.prefix}\` ${c.name} (${c.kind})`).join('\n') || '-',
		`## ${m.ref_operations()}`, (operations.ok ? operations.value : []).map((o) => `- \`${o.code}\` ${o.description}`).join('\n') || '-',
		`## ${m.mcp_summary_drafts()}`, drafts.map((f) => `- \`${f.base}\` ${f.description}: v${f.draftVer}${f.currentVer === null ? '' : ` (v${f.currentVer} current)`}`).join('\n') || '-',
	].join('\n\n');
}

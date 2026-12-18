/**
 * The Guide's worked example (story product-07): the NFT channel `a:chan`, as the sample catalog
 * defines it (packages/core/src/catalog/sample.ts), so anyone can open the real thing in the
 * `yarn dev` instance. Data, not messages, except the words a translation would change.
 */
import type { DraftDefinition } from '@wyatt/core/catalog';
import { m } from '$lib/i18n';

type Example = Pick<DraftDefinition, 'spec' | 'familyScript' | 'priceFormula' | 'explodeDefault' | 'parameters' | 'lines' | 'processes' | 'notes' | 'documents'>;

const none: Example = { spec: null, familyScript: null, priceFormula: null, explodeDefault: 'none', parameters: [], lines: [], processes: [], notes: [], documents: [] };

export function exampleComponents() {
	const diameter = () => [
		{ pos: 1, var: 'D', type: 'enum' as const, unitCode: null, description: m.guide_ex_nominal_diameter(), defaultValue: null, min: null, max: null,
			allowed: [{ value: '75', description: '75 mm' }, { value: '100', description: '100 mm' }] },
	];
	return [
		{ base: 'b:pipe', unitCode: 'm', description: m.guide_ex_pipe(), parameters: diameter() },
		{ base: 'b:cap', unitCode: 'ea', description: m.guide_ex_cap(), parameters: diameter() },
		{ base: 'b:netcup', unitCode: 'ea', description: m.guide_ex_netcup(), parameters: [] },
	];
}

/** The channel's definition, whole. The Guide shows it a section at a time. */
export function exampleChannel(): Example {
	return {
		...none,
		spec: m.guide_ex_spec(),
		parameters: [
			{ pos: 1, var: 'L', type: 'num', unitCode: 'mm', description: m.guide_ex_length(), defaultValue: null, min: 300, max: 3000, allowed: [] },
			{ pos: 2, var: 'N', type: 'num', unitCode: 'ea', description: m.guide_ex_sites(), defaultValue: null, min: 1, max: 30, allowed: [] },
			{ pos: 3, var: 'D', type: 'enum', unitCode: null, description: m.guide_ex_diameter(), defaultValue: '75', min: null, max: null,
				allowed: [{ value: '75', description: '75 mm' }, { value: '100', description: '100 mm' }] },
		],
		lines: [
			{ pos: 1, component: 'b:pipe', childParams: ['D'], qty: 'L / 1000', when: null, script: null, processIdx: 1, childVer: null, comment: null },
			{ pos: 2, component: 'b:cap', childParams: ['D'], qty: '2', when: null, script: null, processIdx: 3, childVer: null, comment: null },
			{ pos: 3, component: 'b:netcup', childParams: [], qty: 'N', when: null, script: null, processIdx: null, childVer: null, comment: m.guide_ex_loose() },
		],
		processes: [
			{ idx: 1, operationCode: 'cut', nextIdx: 2, setupTime: '5', laborPerUnit: '1', machinePerUnit: null, description: m.guide_ex_cut() },
			{ idx: 2, operationCode: 'drill', nextIdx: 3, setupTime: '10', laborPerUnit: '0.5 * N', machinePerUnit: null, description: m.guide_ex_drill() },
			{ idx: 3, operationCode: 'assy', nextIdx: null, setupTime: null, laborPerUnit: '2', machinePerUnit: null, description: m.guide_ex_assy() },
		],
		notes: [
			{ processIdx: 2, seq: 1, type: 'step', body: m.guide_ex_note_spacing(), documentId: null, measure: null },
			{ processIdx: 2, seq: 2, type: 'qc', body: m.guide_ex_note_hole(), documentId: null, measure: { name: m.guide_ex_hole(), units: 'mm', nominal: 51, min: 50.5, max: 52 } },
		],
	};
}

export const onlyParameters = (d: Example): Example => ({ ...none, parameters: d.parameters });
export const onlyLines = (d: Example): Example => ({ ...none, lines: d.lines });
export const onlyRouting = (d: Example): Example => ({ ...none, processes: d.processes, notes: d.notes });

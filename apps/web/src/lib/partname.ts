/** What a partname's values mean (global/ui.md, "Showing partnames and values"). */
import type { ParameterDef } from '@wyatt/core/catalog';
import { num } from '$lib/i18n';

/** What the meanings need of a parameter. */
export type ParamInfo = Pick<ParameterDef, 'var' | 'type' | 'unitCode' | 'description' | 'allowed'>;

export interface ValueMeaning {
	var: string;
	/** The value in the reader's locale, with its unit or its choice's meaning. */
	text: string;
	description: string;
}

/** Count units add nothing after a number ("N 6", not "N 6 ea"). */
const SILENT_UNITS = new Set(['ea']);

/** One meaning per value, in parameter order. Values without a parameter are left out. */
export function valueMeanings(params: string[], parameters: ParamInfo[]): ValueMeaning[] {
	return params.flatMap((value, i) => {
		const p = parameters[i];
		if (!p) return [];
		let text = value;
		if (p.type === 'num') {
			text = num(value, { useGrouping: false });
			if (p.unitCode && !SILENT_UNITS.has(p.unitCode)) text += ` ${p.unitCode}`;
		} else if (p.type === 'enum') {
			const choice = p.allowed.find((a) => a.value === value);
			if (choice?.description && choice.description !== value) text = choice.description;
		}
		return [{ var: p.var, text, description: p.description }];
	});
}

/** The partname pattern of a family: `a:chan(L,N,D)`, or the base alone without parameters. */
export function pattern(base: string, parameters: Array<{ var: string }>): string {
	return parameters.length ? `${base}(${parameters.map((p) => p.var || '?').join(',')})` : base;
}

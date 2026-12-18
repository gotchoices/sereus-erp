/**
 * Model errors in words (global/ui.md, "Messages"): what was refused, which rule, what to do.
 * A refusal's rule name picks its message (`rule_<Rule>` in messages/en/app.json). No message
 * shows a code or a database term; an error with no message of its own says so in general words,
 * and its detail goes to the server log.
 */
import type { CoreError } from '@wyatt/core';
import type { Class } from '@wyatt/core/catalog';
import { hasMsg, list, m, msg } from '$lib/i18n';

/** Release checks name the line in the model's own sentence; shown as they are. */
const SENTENCES = new Set(['ChildParamCount', 'ChildNotReleased']);

/** Any model error, in words. */
export function errorText(error: CoreError): string {
	if (error.kind === 'refused' && error.rule && SENTENCES.has(error.rule)) return error.message.replace(/^line/, m.rule_line());
	if (error.kind === 'refused' && error.rule && hasMsg(`rule_${error.rule}`)) return msg(`rule_${error.rule}`);
	if (error.kind === 'duplicate' && /ParameterVarUnique|Parameter\.Var/.test(error.message)) return m.rule_ParameterVarUnique();
	if (error.kind === 'unavailable') return m.error_unavailable();
	// The model's own sentences are plain English words with the values that failed. Translating
	// them needs structured errors from the model (docs/STATUS.md).
	if (error.kind === 'refused') console.warn('wyatt-web: a refusal without a message of its own:', error);
	return error.message;
}

export function familyCreateError(error: CoreError, input: { base: string }, classes: Class[]): string {
	const prefix = input.base.includes(':') ? input.base.slice(0, input.base.indexOf(':')) : input.base.slice(0, 1);
	if (error.kind === 'invalid') return m.rule_FamilyBaseFormat();
	if (error.kind === 'duplicate') return m.family_exists({ base: input.base });
	if (error.kind === 'refused' && error.rule === 'FamilyClass') {
		return classes.length
			? m.family_no_class({ prefix, known: list(classes.map((c) => `${c.prefix} (${c.name})`)) })
			: m.family_no_classes();
	}
	return errorText(error);
}

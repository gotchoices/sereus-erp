/**
 * Messages and formatting (design/specs/web/global/ui.md, "Language").
 *
 * Every text the app shows is a message from messages/<locale>/*.json, compiled by Paraglide into
 * `m.<key>(…)`. Numbers and dates go through the locale's formatting here, never string building.
 * Partnames are the exception: their values are always written in canonical form.
 */
import { m } from '$lib/paraglide/messages.js';
import { getLocale } from '$lib/paraglide/runtime.js';

export { m };

type MessageFn = (inputs?: Record<string, unknown>) => string;

/** A message by key, for keys built from data (term ids, states). Missing keys show the key. */
export function msg(key: string, inputs?: Record<string, unknown>): string {
	const fn = (m as unknown as Record<string, MessageFn | undefined>)[key];
	return fn ? fn(inputs) : key;
}

/** Whether a message exists (optional glossary examples). */
export function hasMsg(key: string): boolean {
	return typeof (m as unknown as Record<string, unknown>)[key] === 'function';
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A message's light markup as HTML: `code`, [text](/path), and lines starting "- " or "1. "
 * as lists. Everything else is escaped, so a
 * message (or data shown inside one) can never inject markup. Only for message text.
 */
export function rich(text: string): string {
	const inline = (t: string) =>
		escape(t)
			.replace(/`([^`]+)`/g, '<code>$1</code>')
			.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
	if (!text.includes('\n')) return inline(text);
	// Lines: "- item" make a bulleted list, "1. item" a numbered one, the rest are paragraphs.
	const out: string[] = [];
	let list: 'ul' | 'ol' | null = null;
	for (const line of text.split('\n')) {
		const item = /^\s*(?:(-)|\d+\.)\s+(.*)$/.exec(line);
		const kind = item ? (item[1] ? 'ul' : 'ol') : null;
		if (list && kind !== list) {
			out.push(`</${list}>`);
			list = null;
		}
		if (item) {
			if (!list) out.push(`<${(list = kind!)} class="rich">`);
			out.push(`<li>${inline(item[2]!)}</li>`);
		} else if (line.trim()) out.push(`<span class="rich-p">${inline(line)}</span>`);
	}
	if (list) out.push(`</${list}>`);
	return out.join('');
}

/** A number in the reader's locale. Grouping is off for values that are names, like parameter values. */
export function num(n: number | string | null | undefined, opts: Intl.NumberFormatOptions = {}): string {
	if (n === null || n === undefined || n === '') return '';
	const v = typeof n === 'number' ? n : Number(n);
	if (!Number.isFinite(v)) return String(n);
	return new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 9, ...opts }).format(v);
}

/** "a, b and c" in the reader's locale. */
export function list(items: string[]): string {
	return new Intl.ListFormat(getLocale(), { type: 'conjunction' }).format(items);
}

/** A date (the day) in the reader's locale. */
export function day(iso: string | null | undefined): string {
	if (!iso) return '';
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(iso));
}

/** A date and time in the reader's locale. */
export function dayTime(iso: string | null | undefined): string {
	if (!iso) return '';
	return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

/** A time of day in the reader's locale. */
export function time(iso: string | Date): string {
	return new Intl.DateTimeFormat(getLocale(), { timeStyle: 'short' }).format(typeof iso === 'string' ? new Date(iso) : iso);
}

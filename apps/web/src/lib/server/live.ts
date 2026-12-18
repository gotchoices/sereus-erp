/**
 * Live pages (story product-06 step 7): open pages hear when the catalog changes, by a write on
 * this machine (a screen, an agent tool) or one copied in from another machine, and load their
 * data again. Served to browsers as server-sent events at `/events`.
 *
 * Two sources: writes made through this process are announced when they succeed (`announcing`
 * wraps the model); commits from other machines come from Sereus's table watch on the catalog
 * strand (`Installation.watchCatalog`), followed again when the catalog or its database changes.
 */
import { EventEmitter } from 'node:events';
import type { CatalogModel } from '@wyatt/core/catalog';
import { installation } from './node';

const HUB = Symbol.for('wyatt.web.live');
type Hub = { events: EventEmitter; watching: { strandId: string; stop: () => void } | null; timer: ReturnType<typeof setInterval> | null };
const hub: Hub = ((globalThis as { [HUB]?: Hub })[HUB] ??= { events: new EventEmitter().setMaxListeners(0), watching: null, timer: null });

/** Tell every open page the catalog changed. */
export function catalogChanged(): void {
	hub.events.emit('catalog');
}

/** Hear catalog changes (one per open page). Returns the unsubscribe. */
export function onCatalogChange(listener: () => void): () => void {
	hub.events.on('catalog', listener);
	ensureWatch();
	return () => hub.events.off('catalog', listener);
}

// ── Changes from other machines ─────────────────────────────────────────────────

async function follow(): Promise<void> {
	if (process.env.WYATT_DATA === 'memory') return; // in memory, only this process writes
	try {
		const inst = await installation();
		const strandId = await inst.catalogStrandId();
		if (hub.watching?.strandId === strandId) return;
		hub.watching?.stop();
		hub.watching = { strandId, stop: inst.watchCatalog(strandId, catalogChanged) };
	} catch {
		// Not ready (setting up, syncing, hibernating): the next check tries again.
		hub.watching?.stop();
		hub.watching = null;
	}
}

/** Watch while pages listen; check every few seconds that the watch follows the current catalog. */
function ensureWatch(): void {
	void follow();
	hub.timer ??= setInterval(() => {
		if (hub.events.listenerCount('catalog') === 0) return;
		void follow();
	}, 10_000);
	hub.timer.unref?.();
}

// ── Changes made here ───────────────────────────────────────────────────────────

/** Model calls that change the catalog; a successful one is announced. */
const WRITES = new Set(['create', 'update', 'remove', 'put', 'set', 'name', 'startDraft', 'saveDraft', 'discardDraft', 'release', 'retire', 'revise', 'number']);

/** The model, announcing each successful change it makes. */
export function announcing(catalog: CatalogModel): CatalogModel {
	return new Proxy(catalog, {
		get(target, area, receiver) {
			const value = Reflect.get(target, area, receiver);
			if (!value || typeof value !== 'object') return value;
			return new Proxy(value as object, {
				get(t, op, r) {
					const fn = Reflect.get(t, op, r);
					if (typeof fn !== 'function' || !WRITES.has(String(op))) return fn;
					return async (...args: unknown[]) => {
						const result = await fn.apply(t, args);
						if (result && typeof result === 'object' && 'ok' in result && result.ok) catalogChanged();
						return result;
					};
				},
			});
		},
	});
}

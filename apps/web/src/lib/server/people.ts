/**
 * People by name (global/ui.md, "Showing partnames and values"): who released a version or made a
 * revision is recorded as the machine's ID; the page shows the name the party gave that machine.
 */
import type { CatalogModel } from '@wyatt/core/catalog';
import type { BackendStatus } from './data';

/** Machine names by peer ID, this machine's own included. */
export async function machineNames(catalog: CatalogModel, status: BackendStatus): Promise<Record<string, string>> {
	const r = await catalog.machines.list();
	const names: Record<string, string> = {};
	for (const m of r.ok ? r.value : []) names[m.peerId] = m.label;
	if (status.peerId && status.machineLabel && !names[status.peerId]) names[status.peerId] = status.machineLabel;
	return names;
}

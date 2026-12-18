import { m } from '$lib/i18n';

/** Words for why a catalog is not ready on this machine yet (Sereus `strand:syncing` phases). */
export function waitWords(phase: string | null | undefined): string {
	switch (phase) {
		case 'awaiting-member':
			return m.strand_awaiting_member();
		case 'seat':
			return m.strand_seat();
		default:
			return m.strand_copying();
	}
}

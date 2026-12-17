/** Words for why a catalog is not ready on this machine yet (Sereus `strand:syncing` phases). */
export function waitWords(phase: string | null | undefined): string {
	switch (phase) {
		case 'awaiting-member':
			return 'waiting for a machine that has it…';
		case 'seat':
			return 'recording this machine’s membership…';
		default:
			return 'copying…';
	}
}

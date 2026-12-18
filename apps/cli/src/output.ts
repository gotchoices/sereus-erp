/** Printing for people: tables and the status summary. `--json` bypasses all of it. */
import { stringify } from 'yaml';
import type { ForwardingStatus, StatusReport } from '@wyatt/node';

export function json(value: unknown): number {
  console.log(JSON.stringify(value, null, 2));
  return 0;
}

export function yaml(value: unknown): void {
  process.stdout.write(stringify(value, { lineWidth: 0 }));
}

export function table(head: string[], rows: string[][]): void {
  if (rows.length === 0) {
    console.log('(none)');
    return;
  }
  const width = head.map((h, i) => Math.max(h.length, ...rows.map((r) => (r[i] ?? '').length)));
  const line = (r: string[]) => r.map((c, i) => (c ?? '').padEnd(width[i]!)).join('  ').trimEnd();
  console.log(line(head));
  console.log(line(width.map((w) => '-'.repeat(w))));
  for (const r of rows) console.log(line(r));
}

export function status(s: StatusReport): void {
  console.log(`machine:   ${s.machineLabel ?? '(not set up)'}${s.peerId ? `  (${s.peerId})` : ''}`);
  console.log(`state:     ${s.phase}${s.error ? `: ${s.error}` : ''}`);
  console.log(`folder:    ${s.home}`);
  if (s.partyId) console.log(`party:     ${s.partyId} (${s.origin === 'founded' ? 'started here' : 'joined'})`);
  console.log(`owner:     ${s.owner ? 'yes, this machine holds an owner key' : 'no'}${s.ownerKeyCount === 1 ? '  (only one owner key: make a recovery key)' : ''}`);
  console.log(`connected: ${s.connected} other machine(s)`);
  for (const a of s.addresses) console.log(`reachable: ${a}`);
  if (s.catalogPort) console.log(`catalogs:  on WebSocket port ${s.catalogPort}`);
  if (s.portForwarding) for (const l of forwardingLines(s.portForwarding)) console.log(`router:    ${l}`);
  strands(s);
}

const FORWARDING: Record<ForwardingStatus['state'], string> = {
  searching: 'looking for the router (UPnP)…',
  forwarded: 'forwarding every port',
  partial: 'forwarding some ports',
  failed: 'not forwarding',
  'not-needed': 'not asked: this machine holds a public address; allow the ports in its firewall',
  stopped: 'stopped: any forwards it made are removed',
};

/** Port forwarding in a few lines: what the router does, and what is wrong if anything. */
export function forwardingLines(f: ForwardingStatus): string[] {
  const lines = [FORWARDING[f.state] + (f.router ? ` (router ${f.router.host}, this machine ${f.router.lanAddress})` : '')];
  const fwd = f.ports.filter((p) => p.externalPort !== null).map((p) => (p.externalPort === p.port ? `${p.port}` : `${p.port} as ${p.externalPort}`));
  if (fwd.length) lines.push(`TCP ${fwd.join(', ')}${f.advertisedHosts.length ? ` at ${f.advertisedHosts.map((h) => h.replace(/^\/(ip4|ip6|dns4)\//, '')).join(', ')}` : ''}`);
  if (f.problem) lines.push(f.problem);
  return lines;
}

export function strands(s: StatusReport): void {
  console.log('');
  table(['', 'strand', 'name', 'company', 'state', 'purpose'], s.strands.map((x) => [
    x.current ? '*' : '', x.id.slice(0, 8), x.name ?? '', x.company ?? '', stateWords(x), x.purpose ?? '',
  ]));
  for (const x of s.strands) if (x.problem) console.log(`\n${x.name ?? x.id.slice(0, 8)}: ${x.problem}`);
  if (s.needsChoice) console.log('\nSeveral catalogs: choose one with "wyatt use <strand>".');
}

const WAITING: Record<string, string> = {
  'awaiting-member': 'waiting for a machine that holds it',
  'first-sync': 'copying',
  seat: 'recording membership',
};

export function stateWords(x: StatusReport['strands'][number]): string {
  if (x.writable) return 'ready';
  if (x.problem) return 'cannot open';
  return (x.waiting && WAITING[x.waiting]) ?? x.state;
}

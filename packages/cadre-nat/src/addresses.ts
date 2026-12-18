/**
 * Pure helpers over addresses and ports: which IPv4 addresses are public, which ports a node
 * has bound, and which outside ports to try when the router refuses the first.
 */
import { networkInterfaces, type NetworkInterfaceInfo } from 'node:os';

export type Interfaces = Record<string, NetworkInterfaceInfo[] | undefined>;

/** Ranges that are never reachable from the internet (RFC 6890 and friends). */
const NOT_PUBLIC: ReadonlyArray<[number, number]> = [
  [0x00000000, 8], // 0.0.0.0/8 this network
  [0x0a000000, 8], // 10/8 private
  [0x64400000, 10], // 100.64/10 carrier-grade NAT (RFC 6598)
  [0x7f000000, 8], // 127/8 loopback
  [0xa9fe0000, 16], // 169.254/16 link-local
  [0xac100000, 12], // 172.16/12 private
  [0xc0000000, 24], // 192.0.0/24 protocol assignments
  [0xc0000200, 24], // 192.0.2/24 documentation
  [0xc0a80000, 16], // 192.168/16 private
  [0xc6120000, 15], // 198.18/15 benchmarking
  [0xc6336400, 24], // 198.51.100/24 documentation
  [0xcb007100, 24], // 203.0.113/24 documentation
  [0xe0000000, 3], // 224/4 multicast and 240/4 reserved
];

function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const octets = m.slice(1).map(Number);
  if (octets.some((o) => o > 255)) return null;
  return ((octets[0]! << 24) | (octets[1]! << 16) | (octets[2]! << 8) | octets[3]!) >>> 0;
}

function inRange(n: number, [base, bits]: [number, number]): boolean {
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return ((n & mask) >>> 0) === base;
}

export function isIpv4(ip: string): boolean {
  return ipv4ToInt(ip) !== null;
}

/** An IPv4 address the internet can route to this machine's network. */
export function isPublicIpv4(ip: string): boolean {
  const n = ipv4ToInt(ip);
  return n !== null && !NOT_PUBLIC.some((r) => inRange(n, r));
}

/** The first public IPv4 an interface of this machine holds (a VPS, a routed server), or null. */
export function publicInterfaceIp(interfaces: Interfaces = networkInterfaces()): string | null {
  for (const entries of Object.values(interfaces)) {
    for (const e of entries ?? []) {
      if (e.family === 'IPv4' && !e.internal && isPublicIpv4(e.address)) return e.address;
    }
  }
  return null;
}

/**
 * The TCP ports a node listens on for the local network, read from the addresses it reports:
 * `/ip4/<private address>/tcp/<port>` with or without `/ws`. Relay (`/p2p-circuit`), loopback and
 * public addresses are skipped, so a port the node only advertises (a public host's) is not
 * mistaken for one it bound. Plus the shared strand WebSocket port, when the node bound one.
 *
 * The control node's addresses only: a strand node's own TCP port is chosen by the system and
 * is never forwarded; strands are reached on the shared WebSocket port.
 */
export function boundPorts(multiaddrs: ReadonlyArray<string>, sharedWsPort: number | null): number[] {
  const ports = new Set<number>();
  for (const a of multiaddrs) {
    if (a.includes('/p2p-circuit')) continue;
    const m = /^\/ip4\/([\d.]+)\/tcp\/(\d+)(?:\/ws)?(?:\/p2p\/[^/]+)?$/.exec(a);
    if (!m) continue;
    const ip = m[1]!;
    if (ip.startsWith('127.') || isPublicIpv4(ip) || !isIpv4(ip)) continue;
    const port = Number(m[2]);
    if (port > 0 && port < 65536) ports.add(port);
  }
  if (sharedWsPort && sharedWsPort > 0) ports.add(sharedWsPort);
  return [...ports].sort((a, b) => a - b);
}

/**
 * Outside ports to try for `port` when another device on the network already holds it there.
 * Deterministic, so the same machine asks for the same ports after a restart and the addresses
 * others saved for it keep working.
 */
export function alternatePorts(port: number, count = 3): number[] {
  const out: number[] = [];
  for (let k = 1; out.length < count && k < 60; k++) {
    const p = 1024 + ((port - 1024 + k * 1000) % (65536 - 1024));
    if (p !== port) out.push(p);
  }
  return out;
}

/** `4101, 4102, 4103` → `4101–4103`; others joined with commas. */
export function portList(ports: ReadonlyArray<number>): string {
  const sorted = [...ports].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j]! + 1) j++;
    runs.push(j - i >= 2 ? `${sorted[i]}–${sorted[j]}` : sorted.slice(i, j + 1).join(', '));
    i = j + 1;
  }
  return runs.join(', ');
}

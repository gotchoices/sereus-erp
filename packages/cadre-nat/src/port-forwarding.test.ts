import { describe, expect, it } from 'vitest';
import type { PublicReach } from '@serfab/cadre-core';
import { alternatePorts, boundPorts, isPublicIpv4, portList } from './addresses.js';
import { GatewayError, type Gateway, type RouterInfo } from './gateway.js';
import { PortForwarding, type ForwardingNode } from './port-forwarding.js';

const LAN = { en0: [{ address: '192.168.1.20', family: 'IPv4', internal: false, netmask: '255.255.255.0', mac: '', cidr: '192.168.1.20/24' }] } as never;
const VPS = { eth0: [{ address: '203.1.2.3', family: 'IPv4', internal: false, netmask: '255.255.255.0', mac: '', cidr: '203.1.2.3/24' }] } as never;

class FakeRouter implements Gateway {
  table = new Map<number, number>(); // outside → inside
  held = new Set<number>(); // outside ports another device holds
  found: RouterInfo | null = { host: '192.168.1.1', lanAddress: '192.168.1.20' };
  wanIp: string | null = '81.2.3.4';
  anyPort = true;
  refuse: GatewayError | null = null;
  discoveries = 0;
  closed = false;

  async discover() { this.discoveries++; return this.found; }
  async map(inside: number, outside: number) {
    if (this.refuse) throw this.refuse;
    if (this.held.has(outside)) throw new GatewayError('conflict', `outside port ${outside}: another device on this network already holds that outside port (UPnP error 718)`, 718);
    this.table.set(outside, inside);
  }
  async mapAny(inside: number) {
    if (!this.anyPort) throw new GatewayError('unsupported', 'not offered');
    let p = 50000;
    while (this.held.has(p) || this.table.has(p)) p++;
    this.table.set(p, inside);
    return p;
  }
  async unmap(outside: number) { this.table.delete(outside); }
  async externalIp() { return this.wanIp; }
  close() { this.closed = true; }
}

class FakeNode implements ForwardingNode {
  reach: PublicReach;
  constructor(hosts: string[] = []) { this.reach = { hosts }; }
  getMultiaddrs() {
    return ['/ip4/127.0.0.1/tcp/4101/p2p/x', '/ip4/192.168.1.20/tcp/4101/p2p/x', '/ip4/192.168.1.20/tcp/4102/ws/p2p/x', '/ip4/9.9.9.9/tcp/4101/p2p/y/p2p-circuit/p2p/x'];
  }
  strandPortReport() { return { sharedWsPort: 4103 }; }
  getPublicReach() { return structuredClone(this.reach); }
  setPublicReach(r: PublicReach) { this.reach = structuredClone(r); return r; }
}

function setup(o: { hosts?: string[]; interfaces?: object; echo?: string | null } = {}) {
  const router = new FakeRouter();
  const node = new FakeNode(o.hosts);
  const fwd = new PortForwarding({
    node, gateway: router, interfaces: () => (o.interfaces ?? LAN) as never,
    publicIpProbe: o.echo === undefined ? null : async () => o.echo ?? null,
  });
  return { router, node, fwd };
}

describe('addresses', () => {
  it('reads the LAN listen ports and the shared strand port, not loopback, relay or public ones', () => {
    expect(boundPorts(new FakeNode().getMultiaddrs(), 4103)).toEqual([4101, 4102, 4103]);
    expect(boundPorts(['/ip4/81.2.3.4/tcp/4101', '/dns4/erp.example.com/tcp/4101'], null)).toEqual([]);
  });
  it('knows public from private and carrier-grade addresses', () => {
    expect(isPublicIpv4('81.2.3.4')).toBe(true);
    for (const ip of ['10.0.0.1', '192.168.1.1', '172.20.0.1', '100.64.3.2', '127.0.0.1', '169.254.1.1', 'x']) expect(isPublicIpv4(ip)).toBe(false);
  });
  it('gives stable alternates and readable port lists', () => {
    expect(alternatePorts(4101)).toEqual([5101, 6101, 7101]);
    expect(alternatePorts(65000)[0]).toBeGreaterThanOrEqual(1024);
    expect(portList([4103, 4101, 4102, 9000])).toBe('4101–4103, 9000');
  });
});

describe('PortForwarding', () => {
  it('forwards each port to the same number and advertises the router\'s public address', async () => {
    const { router, node, fwd } = setup();
    const s = await fwd.start();
    expect(s.state).toBe('forwarded');
    expect(s.problem).toBeNull();
    expect([...router.table]).toEqual([[4101, 4101], [4102, 4102], [4103, 4103]]);
    expect(node.reach).toEqual({ hosts: ['/ip4/81.2.3.4'], ports: { 4101: 4101, 4102: 4102, 4103: 4103 } });
    await fwd.stop();
    expect(router.table.size).toBe(0);
    expect(node.reach).toEqual({ hosts: [] });
    expect(router.closed).toBe(true);
    expect(fwd.status().state).toBe('stopped');
  });

  it('keeps a declared public name, and leaves the forwards in place with keepOnStop', async () => {
    const router = new FakeRouter();
    const node = new FakeNode(['/dns4/erp.example.com']);
    const fwd = new PortForwarding({ node, gateway: router, interfaces: () => LAN, publicIpProbe: null, keepOnStop: true });
    await fwd.start();
    expect(node.reach.hosts).toEqual(['/dns4/erp.example.com']);
    await fwd.stop();
    expect(router.table.size).toBe(3);
    expect(node.reach).toEqual({ hosts: ['/dns4/erp.example.com'] });
  });

  it('takes another outside port when a device holds one, and advertises that number', async () => {
    const { router, node, fwd } = setup();
    router.held.add(4101);
    expect((await fwd.start()).state).toBe('forwarded');
    expect(fwd.status().ports[0]).toMatchObject({ port: 4101, externalPort: 50000 });
    expect(node.reach.ports).toMatchObject({ 4101: 50000 });
    // Renewal keeps the outside port it got.
    await fwd.refresh();
    expect(fwd.status().ports[0]!.externalPort).toBe(50000);
    await fwd.stop();
  });

  it('tries fixed alternates on a router that cannot choose a port', async () => {
    const { router, fwd } = setup();
    router.anyPort = false;
    router.held.add(4101).add(5101);
    await fwd.start();
    expect(fwd.status().ports[0]!.externalPort).toBe(6101);
    await fwd.stop();
  });

  it('reports a partial forward with the refused port and what to do', async () => {
    const { router, node, fwd } = setup();
    router.anyPort = false;
    router.held.add(4103).add(5103).add(6103).add(7103);
    const s = await fwd.start();
    expect(s.state).toBe('partial');
    expect(s.problem).toMatch(/Port 4103: .*already holds/);
    expect(s.problem).toMatch(/forward TCP 4103 by hand on the router to 192\.168\.1\.20/);
    expect(node.reach.ports).toEqual({ 4101: 4101, 4102: 4102 });
    await fwd.stop();
  });

  it('fails plainly when no router answers, and searches again next pass', async () => {
    const { router, node, fwd } = setup();
    router.found = null;
    const s = await fwd.start();
    expect(s.state).toBe('failed');
    expect(s.problem).toMatch(/No router answered.*forward TCP 4101–4103 by hand/);
    expect(node.reach).toEqual({ hosts: [] });
    router.found = { host: '192.168.1.1', lanAddress: '192.168.1.20' };
    expect((await fwd.refresh()).state).toBe('forwarded');
    expect(router.discoveries).toBe(2);
    await fwd.stop();
  });

  it('fails plainly when the router refuses', async () => {
    const { router, fwd } = setup();
    router.refuse = new GatewayError('refused', 'outside port 4101: the router does not let this machine change its port forwards (UPnP error 606)', 606);
    const s = await fwd.start();
    expect(s.state).toBe('failed');
    expect(s.problem).toMatch(/forwarded no port.*does not let this machine/);
    await fwd.stop();
  });

  it('says forwarding cannot help behind another NAT', async () => {
    const { router, node, fwd } = setup();
    router.wanIp = '100.72.1.9';
    const s = await fwd.start();
    expect(s.state).toBe('failed');
    expect(s.behindAnotherNat).toBe(true);
    expect(s.problem).toMatch(/behind another NAT/);
    expect(node.reach).toEqual({ hosts: [] });
    await fwd.stop();
  });

  it('detects another NAT from the echo service when the router claims a public address', async () => {
    const { fwd } = setup({ echo: '81.9.9.9' });
    const s = await fwd.start();
    expect(s.behindAnotherNat).toBe(true);
    expect(s.publicIp).toBe('81.9.9.9');
    await fwd.stop();
  });

  it('needs no router on a machine that holds a public address', async () => {
    const { router, fwd } = setup({ interfaces: VPS });
    const s = await fwd.start();
    expect(s.state).toBe('not-needed');
    expect(s.publicIp).toBe('203.1.2.3');
    expect(router.discoveries).toBe(0);
    await fwd.stop();
  });

  it('reports a change once, not on each renewal', async () => {
    const { fwd } = setup();
    const seen: string[] = [];
    fwd.onChange((s) => seen.push(s.state));
    await fwd.start();
    await fwd.refresh();
    await fwd.refresh();
    expect(seen).toEqual(['forwarded']);
    await fwd.stop();
    expect(seen).toEqual(['forwarded', 'stopped']);
  });
});

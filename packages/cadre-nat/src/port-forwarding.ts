/**
 * Port forwarding for one running Sereus node: ask the router to forward the ports the node
 * bound, keep the leases renewed, tell the node where it is now reachable from outside, and
 * say plainly when the router will not or when forwarding cannot help.
 *
 * Use it from the process that runs the node:
 *
 *   const fwd = new PortForwarding({ node });
 *   fwd.onChange((s) => console.log(s.state, s.problem ?? ''));
 *   await fwd.start();      // never throws for a router's refusal: read status()
 *   …
 *   await fwd.stop();       // removes the forwards and restores what the node advertised
 *
 * Each pass (at start, every `renewMs`, and on refresh()):
 *   1. A machine that holds a public IPv4 itself needs no router: state `not-needed`.
 *   2. The ports come from the node: its control node's LAN listen ports and its shared strand
 *      WebSocket port. A strand node's own system-chosen TCP port is never forwarded.
 *   3. Each port is forwarded to the same outside port. When another device holds that one,
 *      the router is asked to choose (IGD 2), else a few fixed alternates are tried. A port
 *      forwarded before keeps its outside port across renewals.
 *   4. The router is asked its public address; a public echo service confirms it. A router
 *      whose own address is private, or that disagrees with the echo, is behind another NAT,
 *      and its forwards reach nothing.
 *   5. The node is told where it is reachable (`setPublicReach`): its declared hosts, or else
 *      the public address found, on the outside ports forwarded. When forwarding gives no
 *      reach, the node keeps what it was started with.
 */
import type { PublicReach } from '@serfab/cadre-core';
import { alternatePorts, boundPorts, isPublicIpv4, portList, publicInterfaceIp, type Interfaces } from './addresses.js';
import { describeGatewayError, GatewayError, UpnpGateway, type Gateway, type RouterInfo } from './gateway.js';
import { echoPublicIp, type PublicIpProbe } from './public-ip.js';

/** What this module needs of a node; `CadreNode` has it. */
export interface ForwardingNode {
  getMultiaddrs(): string[];
  strandPortReport(): { sharedWsPort: number | null };
  getPublicReach(): PublicReach;
  setPublicReach(reach: PublicReach): PublicReach;
}

/**
 * - `searching`: the first pass has not finished.
 * - `forwarded`: every port is forwarded and the node advertises where it is reachable.
 * - `partial`: some ports are forwarded, some refused (see `ports`).
 * - `failed`: forwarding does not make this machine reachable (see `problem`).
 * - `not-needed`: this machine holds a public address itself; open the ports in its firewall.
 * - `stopped`: stop() ran.
 */
export type ForwardingState = 'searching' | 'forwarded' | 'partial' | 'failed' | 'not-needed' | 'stopped';

export interface PortForward {
  /** The port the node bound. */
  port: number;
  /** The outside port the router forwards to it; null when it does not. */
  externalPort: number | null;
  /** When the router's lease ends unless renewed; null when not forwarded, or kept until removed. */
  leaseExpiresAt: string | null;
  /** Why the router did not forward it, in plain language; null when it did. */
  error: string | null;
}

export interface ForwardingStatus {
  state: ForwardingState;
  /** What is wrong and what to do, in plain language; null when nothing is. */
  problem: string | null;
  /** The router found, or null when none answered. */
  router: RouterInfo | null;
  /** The router's own internet-side address, as it reports it. */
  routerExternalIp: string | null;
  /** This network's public address, as far as known. */
  publicIp: string | null;
  /** The router is behind another NAT: carrier-grade NAT, or a second router. */
  behindAnotherNat: boolean;
  ports: PortForward[];
  /** The hosts the node advertises because of forwarding (empty when it advertises what it started with). */
  advertisedHosts: string[];
  /** When the last pass finished. */
  checkedAt: string | null;
}

export interface PortForwardingOptions {
  node: ForwardingNode;
  /** The router; default UPnP. */
  gateway?: Gateway;
  /** The label routers show beside each forward (default `sereus`). Ignored with `gateway`. */
  description?: string;
  /** Lease asked of the router (default 1 hour). */
  leaseMs?: number;
  /** How often to renew and re-check (default 30 minutes). */
  renewMs?: number;
  /** How the public address is confirmed; null asks no outside service. Default: public echo services. */
  publicIpProbe?: PublicIpProbe | null;
  /** Ports to forward instead of the ones read from the node. */
  ports?: () => number[];
  /** Leave the forwards in place at stop() (a manager whose nodes outlive it). Default false. */
  keepOnStop?: boolean;
  /** For tests. */
  interfaces?: () => Interfaces;
  now?: () => number;
  log?: (line: string) => void;
}

export const DEFAULT_LEASE_MS = 60 * 60_000;
export const DEFAULT_RENEW_MS = 30 * 60_000;

export class PortForwarding {
  readonly #o: PortForwardingOptions;
  readonly #gateway: Gateway;
  readonly #probe: PublicIpProbe | null;
  readonly #listeners = new Set<(s: ForwardingStatus) => void>();
  readonly #forwards = new Map<number, PortForward>();
  #router: RouterInfo | null = null;
  #base: PublicReach | null = null;
  #status: ForwardingStatus;
  #timer: ReturnType<typeof setInterval> | null = null;
  #pass: Promise<void> = Promise.resolve();
  #stopped = false;

  constructor(o: PortForwardingOptions) {
    this.#o = o;
    this.#gateway = o.gateway ?? new UpnpGateway({ description: o.description });
    this.#probe = o.publicIpProbe === undefined ? echoPublicIp() : o.publicIpProbe;
    this.#status = {
      state: 'searching', problem: null, router: null, routerExternalIp: null, publicIp: null,
      behindAnotherNat: false, ports: [], advertisedHosts: [], checkedAt: null,
    };
  }

  status(): ForwardingStatus {
    return structuredClone(this.#status);
  }

  /** Called with the new status whenever it changes (not on every renewal). Returns the unsubscribe. */
  onChange(listener: (s: ForwardingStatus) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  /** Run the first pass and renew every `renewMs`. Resolves with the status; a router's refusal is reported there, not thrown. */
  async start(): Promise<ForwardingStatus> {
    if (this.#timer || this.#stopped) return this.status();
    this.#base = this.#o.node.getPublicReach();
    this.#timer = setInterval(() => void this.refresh(), this.#o.renewMs ?? DEFAULT_RENEW_MS);
    this.#timer.unref?.();
    return this.refresh();
  }

  /** Run a pass now (renew, pick up ports the node bound since). Passes never overlap. */
  refresh(): Promise<ForwardingStatus> {
    this.#pass = this.#pass.then(() => this.#runPass()).catch((err) => this.#log(`forwarding pass failed: ${describeGatewayError(err)}`));
    return this.#pass.then(() => this.status());
  }

  /** Stop renewing, remove the forwards (unless `keepOnStop`) and restore what the node advertised. */
  async stop(): Promise<void> {
    if (this.#stopped) return;
    this.#stopped = true;
    if (this.#timer) clearInterval(this.#timer);
    this.#timer = null;
    await this.#pass;
    if (!this.#o.keepOnStop) {
      for (const f of this.#forwards.values()) if (f.externalPort !== null) await this.#gateway.unmap(f.externalPort);
    }
    this.#restoreReach();
    this.#gateway.close();
    this.#forwards.clear();
    this.#set({ ...this.#status, state: 'stopped', problem: null, ports: [], advertisedHosts: [] });
  }

  async #runPass(): Promise<void> {
    if (this.#stopped) return;
    const own = publicInterfaceIp(this.#o.interfaces?.());
    if (own) {
      this.#restoreReach();
      return this.#finish({
        state: 'not-needed', router: null, routerExternalIp: null, publicIp: own, behindAnotherNat: false, ports: [], advertisedHosts: [],
        problem: null,
      });
    }

    const wanted = this.#o.ports?.() ?? boundPorts(this.#o.node.getMultiaddrs(), this.#o.node.strandPortReport().sharedWsPort);
    if (wanted.length === 0) {
      return this.#finish({ ...this.#empty(), state: 'searching', problem: 'The node has not bound any port to forward yet.' });
    }

    if (!this.#router) {
      try {
        this.#router = await this.#gateway.discover();
      } catch (err) {
        this.#restoreReach();
        return this.#finish({ ...this.#empty(), state: 'failed', problem: `${cap(describeGatewayError(err))}. ${byHand(wanted, null)}` });
      }
      if (!this.#router) {
        this.#restoreReach();
        return this.#finish({
          ...this.#empty(), state: 'failed',
          problem: `No router answered a UPnP search: UPnP may be off on the router, or the network has none. ${byHand(wanted, null)}`,
        });
      }
      this.#log(`found a UPnP router at ${this.#router.host}; this machine is ${this.#router.lanAddress} on it`);
    }
    const router = this.#router;

    for (const [port, f] of this.#forwards) {
      if (wanted.includes(port)) continue;
      if (f.externalPort !== null) await this.#gateway.unmap(f.externalPort);
      this.#forwards.delete(port);
    }
    for (const port of wanted) this.#forwards.set(port, await this.#forward(port, this.#forwards.get(port)));
    const ports = wanted.map((p) => this.#forwards.get(p)!);
    const mapped = ports.filter((f) => f.externalPort !== null);

    // Every request unanswered: the router went away or restarted elsewhere. Search again next pass.
    if (mapped.length === 0 && ports.every((f) => f.error?.includes('did not answer'))) this.#router = null;

    const routerExternalIp = await this.#gateway.externalIp();
    let publicIp = routerExternalIp && isPublicIpv4(routerExternalIp) ? routerExternalIp : null;
    let behindAnotherNat = routerExternalIp !== null && !isPublicIpv4(routerExternalIp);
    if (this.#probe && !behindAnotherNat) {
      const echoed = await this.#probe().catch(() => null);
      if (echoed && publicIp && echoed !== publicIp) behindAnotherNat = true;
      publicIp = echoed ?? publicIp;
    }

    const base = this.#base ?? { hosts: [] };
    const declared = base.hosts;
    const hosts = declared.length ? declared : publicIp && !behindAnotherNat ? [`/ip4/${publicIp}`] : [];
    const common = { router, routerExternalIp, publicIp, behindAnotherNat, ports };

    if (behindAnotherNat) {
      this.#restoreReach();
      return this.#finish({
        ...common, state: 'failed', advertisedHosts: [],
        problem: `The router's own address (${routerExternalIp ?? 'unknown'}) is not this network's public address${publicIp ? ` (${publicIp})` : ''}: `
          + 'it is behind another NAT (the provider\'s, or a second router), so its forwards cannot be reached from the internet. '
          + 'Machines elsewhere reach this one through a relay, or put this machine on a public address.',
      });
    }
    if (mapped.length === 0) {
      this.#restoreReach();
      return this.#finish({ ...common, state: 'failed', advertisedHosts: [], problem: `The router forwarded no port. ${refusals(ports)} ${byHand(wanted, router)}` });
    }
    if (hosts.length === 0) {
      this.#restoreReach();
      return this.#finish({
        ...common, state: 'failed', advertisedHosts: [],
        problem: 'The router forwarded the ports but did not say its public address, and none could be found. Set this machine\'s public name or address.',
      });
    }

    // Declared hosts: the person said every port is reached there, so a refused one stays at
    // its own number (it may be forwarded by hand). A found address: only what was forwarded.
    const reachPorts: Record<number, number> = { ...(declared.length ? base.ports ?? {} : {}) };
    for (const f of ports) {
      if (f.externalPort !== null) reachPorts[f.port] = f.externalPort;
      else if (declared.length) reachPorts[f.port] ??= f.port;
    }
    try {
      this.#o.node.setPublicReach({ hosts, ports: reachPorts });
    } catch (err) {
      this.#log(`the node refused the reach: ${describeGatewayError(err)}`);
    }
    const failed = ports.filter((f) => f.externalPort === null);
    return this.#finish({
      ...common, advertisedHosts: hosts,
      state: failed.length ? 'partial' : 'forwarded',
      problem: failed.length ? `${refusals(failed)} ${byHand(failed.map((f) => f.port), router)}` : null,
    });
  }

  /** Forward one port: its earlier outside port, else the same number, else the router's choice, else alternates. */
  async #forward(port: number, prev: PortForward | undefined): Promise<PortForward> {
    const leaseMs = this.#o.leaseMs ?? DEFAULT_LEASE_MS;
    const lease = Math.ceil(leaseMs / 1000);
    const ok = (externalPort: number): PortForward => {
      if (prev?.externalPort != null && prev.externalPort !== externalPort) void this.#gateway.unmap(prev.externalPort);
      return { port, externalPort, leaseExpiresAt: new Date(this.#now() + leaseMs).toISOString(), error: null };
    };
    const fail = (err: unknown): PortForward => ({ port, externalPort: null, leaseExpiresAt: null, error: cap(describeGatewayError(err)) });
    const conflict = (err: unknown) => err instanceof GatewayError && err.kind === 'conflict';

    const first = [...new Set([prev?.externalPort ?? port, port])];
    let last: unknown = null;
    for (const ext of first) {
      try {
        await this.#gateway.map(port, ext, lease);
        return ok(ext);
      } catch (err) {
        if (!conflict(err)) return fail(err);
        last = err;
      }
    }
    try {
      return ok(await this.#gateway.mapAny(port, lease));
    } catch (err) {
      if (!(err instanceof GatewayError && (err.kind === 'unsupported' || err.kind === 'conflict'))) return fail(err);
    }
    for (const ext of alternatePorts(port)) {
      try {
        await this.#gateway.map(port, ext, lease);
        return ok(ext);
      } catch (err) {
        if (!conflict(err)) return fail(err);
        last = err;
      }
    }
    return fail(last);
  }

  #restoreReach(): void {
    if (!this.#base || this.#status.advertisedHosts.length === 0) return;
    try {
      this.#o.node.setPublicReach(this.#base);
    } catch (err) {
      this.#log(`could not restore the node's reach: ${describeGatewayError(err)}`);
    }
  }

  #empty(): Omit<ForwardingStatus, 'state' | 'problem' | 'checkedAt'> {
    return { router: this.#router, routerExternalIp: null, publicIp: null, behindAnotherNat: false, ports: [], advertisedHosts: [] };
  }

  #finish(s: Omit<ForwardingStatus, 'checkedAt'>): void {
    this.#set({ ...s, checkedAt: new Date(this.#now()).toISOString() });
  }

  #set(next: ForwardingStatus): void {
    const key = (s: ForwardingStatus) => JSON.stringify({ ...s, checkedAt: null, ports: s.ports.map((p) => ({ ...p, leaseExpiresAt: null })) });
    const changed = key(next) !== key(this.#status);
    this.#status = next;
    if (!changed) return;
    for (const l of this.#listeners) {
      try {
        l(this.status());
      } catch { /* a listener's problem */ }
    }
  }

  #now(): number {
    return this.#o.now?.() ?? Date.now();
  }

  #log(line: string): void {
    this.#o.log?.(line);
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function refusals(ports: PortForward[]): string {
  return ports.filter((f) => f.error).map((f) => `Port ${f.port}: ${f.error!.replace(/^./, (c) => c.toLowerCase())}.`).join(' ');
}

function byHand(ports: number[], router: RouterInfo | null): string {
  return `To reach this machine from elsewhere, forward TCP ${portList(ports)} by hand on the router${router ? ` to ${router.lanAddress}` : ''}, or rely on a relay.`;
}

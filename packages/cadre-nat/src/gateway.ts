/**
 * The router: found over UPnP, asked to forward a port, asked for its public address.
 * `Gateway` is the seam; `UpnpGateway` is the real one, over `@runonflux/nat-upnp`, which
 * finds UPnP 1.0 and 2.0 routers alike (it searches for `InternetGatewayDevice:1`, which both
 * answer) and maps through whichever of `WANIPConnection:2`, `WANIPConnection:1` or
 * `WANPPPConnection:1` the router offers.
 */
import { CapabilityUnavailableError, Client, UnsupportedActionError, UpnpError } from '@runonflux/nat-upnp';

/** What discovery learned. */
export interface RouterInfo {
  /** The router's own LAN address. */
  host: string;
  /** This machine's address towards the router: where forwarded ports point, and what a person forwards to by hand. */
  lanAddress: string;
}

/**
 * Why the router did not do what was asked.
 * - `conflict`: another device on the network holds that outside port (UPnP 718).
 * - `unsupported`: the router does not offer the action (an IGD 1 router asked for any-port mapping).
 * - `refused`: the router answered no, for another reason (`code` is its UPnP error code).
 * - `no-answer`: the router did not answer in time, or could not be reached.
 */
export type GatewayErrorKind = 'conflict' | 'unsupported' | 'refused' | 'no-answer';

export class GatewayError extends Error {
  override readonly name = 'GatewayError';
  constructor(readonly kind: GatewayErrorKind, message: string, readonly code: number | null = null) {
    super(message);
  }
}

export interface Gateway {
  /** Find the router. Null when none answered; throws a `GatewayError` when one answered but cannot be used. */
  discover(): Promise<RouterInfo | null>;
  /** Forward outside TCP `externalPort` to this machine's `internalPort` for `leaseSeconds` (0: until removed). */
  map(internalPort: number, externalPort: number, leaseSeconds: number): Promise<void>;
  /** Let the router choose the outside port; resolves with it. Throws `unsupported` on a router that cannot. */
  mapAny(internalPort: number, leaseSeconds: number): Promise<number>;
  /** Remove the forward of outside TCP `externalPort`. Never throws. */
  unmap(externalPort: number): Promise<void>;
  /** The address the router has on the internet side, or null when it will not say. */
  externalIp(): Promise<string | null>;
  /** Release the client. Removes no forward. */
  close(): void;
}

/** How long to wait for a router to answer the search. */
export const DISCOVERY_TIMEOUT_MS = 10_000;
/** How long to wait for one request to the router. */
export const REQUEST_TIMEOUT_MS = 10_000;

/** UPnP error codes worth putting in words; others are shown with the router's own text. */
const CODE_WORDS: Record<number, string> = {
  606: 'the router does not let this machine change its port forwards',
  718: 'another device on this network already holds that outside port',
  724: 'the router only forwards a port to the same port number',
  728: 'the router\'s port forwarding table is full',
};

/** A plain-language reason for a thrown router failure. */
export function describeGatewayError(err: unknown): string {
  if (err instanceof GatewayError) return err.message;
  return err instanceof Error ? err.message : String(err);
}

function deadline(ms: number): { signal: AbortSignal; done(): void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error(`no answer within ${ms / 1000} s`)), ms);
  timer.unref?.();
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

function toGatewayError(err: unknown, what: string): GatewayError {
  if (err instanceof GatewayError) return err;
  if (err instanceof UpnpError) {
    const words = CODE_WORDS[err.code] ?? `${err.description || 'refused'}`;
    return new GatewayError(err.code === 718 ? 'conflict' : 'refused', `${what}: ${words} (UPnP error ${err.code})`, err.code);
  }
  if (err instanceof UnsupportedActionError) return new GatewayError('unsupported', `${what}: the router does not offer ${err.action}`);
  return new GatewayError('no-answer', `${what}: the router did not answer (${err instanceof Error ? err.message : String(err)})`);
}

export interface UpnpGatewayOptions {
  /** The label the router shows beside each forward. */
  description?: string;
}

export class UpnpGateway implements Gateway {
  readonly #description: string;
  #client: Client | null = null;
  #lanAddress: string | null = null;

  constructor(o: UpnpGatewayOptions = {}) {
    this.#description = o.description ?? 'sereus';
  }

  async discover(): Promise<RouterInfo | null> {
    this.close();
    // The library's own search timer runs past ours, so "no router answered" is read from our signal.
    const client = new Client({ timeout: DISCOVERY_TIMEOUT_MS + 1_000, cacheGateway: true });
    const search = deadline(DISCOVERY_TIMEOUT_MS);
    try {
      const info = await client.getGateway({ signal: search.signal });
      const host = new URL(info.gateway.description).hostname;
      const lanAddress = await info.getLocalAddress();
      this.#client = client;
      this.#lanAddress = lanAddress;
      return { host, lanAddress };
    } catch (err) {
      client.close();
      if (search.signal.aborted) return null;
      throw new GatewayError('no-answer', `a router answered but could not be used: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      search.done();
    }
  }

  async map(internalPort: number, externalPort: number, leaseSeconds: number): Promise<void> {
    const { client, lanAddress } = this.#require();
    const op = deadline(REQUEST_TIMEOUT_MS);
    try {
      await client.createMapping({
        public: externalPort,
        private: { port: internalPort, host: lanAddress },
        protocol: 'tcp',
        description: this.#description,
        ttl: leaseSeconds,
        signal: op.signal,
      });
    } catch (err) {
      throw toGatewayError(err, `outside port ${externalPort}`);
    } finally {
      op.done();
    }
  }

  async mapAny(internalPort: number, leaseSeconds: number): Promise<number> {
    const { client, lanAddress } = this.#require();
    const op = deadline(REQUEST_TIMEOUT_MS);
    try {
      const { reservedPort } = await client.createAnyMapping({
        public: internalPort,
        private: { port: internalPort, host: lanAddress },
        protocol: 'tcp',
        description: this.#description,
        ttl: leaseSeconds,
        signal: op.signal,
      });
      return reservedPort;
    } catch (err) {
      const what = `a port of the router's choosing for ${internalPort}`;
      // A router whose description could not be read, or that answers "invalid action" (401) or
      // "optional action not implemented" (602), is treated as one that does not offer it.
      if (err instanceof CapabilityUnavailableError || (err instanceof UpnpError && (err.code === 401 || err.code === 602))) {
        throw new GatewayError('unsupported', `${what}: the router does not offer it`);
      }
      throw toGatewayError(err, what);
    } finally {
      op.done();
    }
  }

  async unmap(externalPort: number): Promise<void> {
    if (!this.#client) return;
    const op = deadline(REQUEST_TIMEOUT_MS);
    try {
      await this.#client.removeMapping({ public: externalPort, protocol: 'tcp', signal: op.signal });
    } catch {
      // Gone already, or the router is unreachable; a lease runs out on its own.
    } finally {
      op.done();
    }
  }

  async externalIp(): Promise<string | null> {
    if (!this.#client) return null;
    const op = deadline(REQUEST_TIMEOUT_MS);
    try {
      return (await this.#client.getPublicIp({ signal: op.signal })) || null;
    } catch {
      return null;
    } finally {
      op.done();
    }
  }

  close(): void {
    this.#client?.close();
    this.#client = null;
    this.#lanAddress = null;
  }

  #require(): { client: Client; lanAddress: string } {
    if (!this.#client || !this.#lanAddress) throw new GatewayError('no-answer', 'no router found yet');
    return { client: this.#client, lanAddress: this.#lanAddress };
  }
}

# cadre-nat: port forwarding for a Sereus node

Asks the local router (UPnP) to forward a running `CadreNode`'s ports, keeps the leases
renewed, tells the node where it is reachable from outside (`setPublicReach`), and reports in
plain language when the router will not forward or when forwarding cannot help.

It is for the process that runs the node: an app that embeds cadre-core and serves (WyattERP's
`wyatt serve`), or a manager such as cadre-host. It runs under Node.js only (UPnP needs UDP
multicast); a phone should not ask, as mobile networks are almost always behind
carrier-grade NAT.

Written in WyattERP to move into the Sereus repository unchanged. Its only runtime dependency
is `@runonflux/nat-upnp`, as cadre-host uses; cadre-core is a peer dependency and is used for its
types only. Nothing in it names WyattERP.

## Use

```ts
import { PortForwarding } from '@wyatt/cadre-nat'; // @serfab/cadre-nat upstream

const fwd = new PortForwarding({ node, description: 'MyApp' });
fwd.onChange((s) => console.log(s.state, s.problem ?? ''));
const first = await fwd.start(); // up to ~15 s; never throws for a router's refusal
// … fwd.status() at any time …
await fwd.stop();                // removes the forwards, restores the node's reach
```

`start()` should be called once the node has started, so its ports are bound. Each pass (at
start, every 30 minutes, and on `refresh()`):

1. **A machine that holds a public IPv4 itself** (a VPS) needs no router: state `not-needed`.
2. **The ports** come from the node: its control node's LAN listen ports (from
   `getMultiaddrs()`) and its shared strand WebSocket port (`strandPortReport().sharedWsPort`).
   A strand node's own system-chosen TCP port is never forwarded. `ports` overrides this.
3. **Each port** is forwarded to the same outside port, on a 1-hour lease. A router that keeps
   only permanent forwards is asked again without a lease (the library does this). When another
   device on the network holds the outside port (two servers behind one router), the router is
   asked to choose one (IGD 2 `AddAnyPortMapping`); a router that cannot gets three fixed
   alternates (port + 1000, + 2000, + 3000), the same ones after every restart, so the addresses
   others saved keep working. A port keeps its outside port across renewals.
4. **The public address**: the router is asked its own, and a public echo service confirms it
   (`publicIpProbe: null` asks none). A router whose own address is private or carrier-grade
   (100.64/10), or that disagrees with the echo, is behind another NAT, and its forwards reach
   nothing.
5. **The node is told** where it is reachable: its declared hosts (`network.publicHosts`) if it
   has any, else `/ip4/<public address>`, on the outside port of each forwarded port. With a
   declared host, a port the router refused is still advertised at its own number (it may be
   forwarded by hand). When forwarding gives no reach, the node keeps what it started with.

`stop()` removes the forwards (`keepOnStop: true` leaves them, for a manager whose nodes outlive
it) and restores the reach the node had at `start()`.

## Status

`status()` and `onChange` give a `ForwardingStatus`. `onChange` fires when something changed,
not on every renewal.

| `state` | Meaning |
|---|---|
| `searching` | The first pass has not finished, or the node has bound no port yet |
| `forwarded` | Every port forwarded; the node advertises where it is reachable |
| `partial` | Some ports forwarded, some refused (`ports[].error`) |
| `failed` | Forwarding does not make the machine reachable: see `problem` |
| `not-needed` | The machine holds a public address; open the ports in its firewall |
| `stopped` | `stop()` ran |

`problem` says what is wrong and what to do, for a person: no router answered (UPnP off, or
none), the router refused and why (UPnP 606 not allowed, 718 port held, 724 same port only, 728
table full), behind another NAT, or no public address known. Where it helps it ends with the
ports to forward by hand and the LAN address to forward them to.

## Testing

`gateway` takes any `Gateway` (discover, map, mapAny, unmap, externalIp, close), and
`interfaces`, `now` and `publicIpProbe` are injectable, so the tests run without a router.
Against a real router it has only been seen to report "no router answered".

## Differences from cadre-host's NAT layer

cadre-host (`packages/cadre-host/src/nat/`) maps every hosted child's ports from a manager
process and keeps the mappings across its own restarts; it also does DDNS and manual-forward
bookkeeping. This module is the part of that which any node needs, driven by the node itself:

* It reads the ports from the running node rather than from a child's `/status`.
* It releases its forwards on stop by default.
* It falls back to another outside port on a conflict, where cadre-host refuses.
* It reports one status per node, with the remedy in words.

cadre-host could use it per child with `keepOnStop: true` and `ports` from the child's report,
keeping its own DDNS and manual forwards around it.

# wyatt: the WyattERP command

`wyatt` runs a WyattERP machine without a browser (a server, a closet machine) and manages
an installation from a terminal. It does what the web app's Settings does: start or join an
installation, invite and remove machines, owner and recovery keys, catalogs, backup and
restore. It runs the same code as the web app (`@wyatt/node`), so an installation started
with one works the same in the other (design/specs/domain/deployment.md).

## Terms

* An **installation** is one company's WyattERP: its data, kept on each of its machines and
  shared between them. Sereus calls it a party, and its machines the cadre.
* A **machine** is one running copy: the web app on a desktop, or `wyatt serve` on a server.
  Each has its own folder (`~/.wyatt` by default) and a name people choose.
* An **owner key** admits and removes machines and founds catalogs. The machine that starts
  an installation holds one. Others get one by an owner grant.
* A **catalog** is a strand: the product data every machine holds a copy of.

## Quickstart

On a server, with Node.js 22 or later (developed on 24) and git:

```bash
git clone https://github.com/gotchoices/sereus-erp.git wyatterp && cd wyatterp
corepack enable && yarn install && yarn build
mkdir -p ~/.local/bin
ln -sf "$PWD/node_modules/.bin/wyatt" ~/.local/bin/wyatt   # the wyatt command, from anywhere

wyatt init new --name "office server" --company "Acme Manufacturing" --public erp.example.com
wyatt serve        # leave running (--upnp: ask the router to forward the ports; or: wyatt service, below)
```

The link puts `wyatt` on your path: `~/.local/bin` is on it in most Linux distributions (log in
again if the folder is new); on macOS, add it. Inside the checkout, `yarn wyatt …` works without
the link. Don't use `npx wyatt` outside the checkout: it fetches an unrelated npm package of that
name.

In a second terminal on the server:

```bash
wyatt owner-grant --label "recovery" --backup > recovery.txt   # print it, keep it offline, delete the file
wyatt invite --label "front office" > invite.txt               # one invitation per machine
```

On a desktop (the same checkout), run `yarn app` in the checkout. It builds what is out of
date, starts the web app at http://localhost:5180 and opens it in the browser (macOS, Linux or
Windows); Ctrl-C stops it. It keeps its data in `~/.wyatt-web` (`WYATT_HOME` to change it),
and listens on this computer only, as it has no login. `--no-open` skips the browser, `--port`
picks another port. Choose **Join an existing installation**, and paste the invitation. The catalog
copies over, and the app opens on it. Or join another server from its terminal:

```bash
wyatt init join "$(cat invite.txt)" --name "closet server"
wyatt serve
```

## Setting up a machine

```
wyatt init new --name <machine> --company <company> [options]
```

Starts a new installation on this machine. The machine founds it, holds its first owner key,
and founds the first catalog, named `Catalog` (`--catalog <name>`, `--purpose <text>`). The
catalog gets a starting set of units (each, pair, meter, millimeter, inch, kilogram, liter,
hour…), product classes (assemblies, bought components, raw materials, supplies, kits, custom)
and operations (cut, drill, assemble, test…), to adjust later. `--no-starter` leaves it empty,
for instance to restore an export into it.

```
wyatt init join <invitation> --name <machine> [--owner-grant <grant>]
```

Joins an installation with an invitation an owner made (`wyatt invite`, or the web app's
Settings, Machines). It waits up to 3 minutes for a machine of the installation to answer.
Nothing is set up if the invitation is refused or no machine answers; try again. With
`--owner-grant` the machine joins as an owner too.

A machine is set up once. To set it up again, stop it and delete its folder.

### Network options (for `init`)

| Option | Default | Meaning |
|---|---|---|
| `--port <n>` | 4101 | TCP port. WebSocket listens on the next port (4102); `--no-ws` turns it off. |
| `--catalog-port <n>` | 4103 | The one WebSocket port every catalog on this machine is reached at. Without WebSocket (`--no-ws`) there is none, and catalogs use ports the system picks. |
| `--public <host>` | none | The name or address machines elsewhere reach this one at. Advertised on every port above. A public IP the machine holds itself is advertised without it. |
| `--desktop` | | A machine that is not a server: any free port, no relay service, no catalog port. |
| `--upnp` | off | While `wyatt serve` runs, ask the router to forward the ports above (UPnP). See below. |

So a server needs three ports open: 4101 to 4103 by default. `wyatt serve` prints which.

A server also relays for machines that cannot be dialed (a laptop behind a home router):
they reserve a slot on it when they join, and the others reach them through it. They need no
port forwarding.

The settings are kept in `<folder>/installation.json` (`network`), which you may edit while
the machine is stopped.

### Asking the router to forward the ports (UPnP)

A server behind a home or office router can ask the router to forward its ports instead of
you forwarding them by hand: `wyatt init … --upnp` saves it (`"upnp": true` in
`installation.json`), or `wyatt serve --upnp` asks for one run (`--no-upnp` skips it for one
run). While `serve` runs it forwards the ports, renews them every 30 minutes, advertises the
router's public address (or your `--public` name) on them, and removes them when it stops.
`serve` prints what the router did, and `wyatt status` shows it under `router:`.

It is off unless asked for, as it opens the machine to the internet. It does not help, and
`serve` says so, when:

* no router answers: UPnP is off on the router (often the default), or there is none;
* the router refuses: not allowed for this machine, or another device holds the port (then
  another outside port is used, and advertised);
* the router is behind another NAT: carrier-grade NAT (some providers, satellite and mobile
  links) or a second router. Machines elsewhere then reach this one through a relay only.

Each failure names the ports to forward by hand and the address to forward them to. A machine
with a public address of its own asks no router.

## Running

```
wyatt serve
```

Runs this machine's node until stopped (Ctrl-C). It prints where it can be reached, then a
line whenever the number of connected machines or a catalog's state changes. While it runs,
every other `wyatt` command goes to it over a local admin channel (loopback only, a token in
`<folder>/admin.json`). When it does not run, a command starts the node for itself and stops
it afterwards.

```
wyatt service [--system]
```

Prints a service definition that runs `wyatt serve`, and the commands that install it. On
Linux it is a systemd user unit, which starts at boot once lingering is on (see "A user service
instead", below); `--system` writes a system unit run as you. On macOS it is a launchd agent,
which starts when you log in, not at boot.

The service runs `wyatt serve` with no options, so it forwards ports only if UPnP is saved in
the machine's settings (`init … --upnp`, or `"upnp": true` in `installation.json`).
`serve --upnp` asks for that one run only. The service also records the path of the Node.js
that printed it: after changing Node (with nvm, for instance), print and install it again.

## Managing the installation

| Command | What it does |
|---|---|
| `wyatt status` | This machine, its connections, addresses and catalogs, and the router's forwarding while `serve` runs with `--upnp` |
| `wyatt machines` | The installation's machines, by name |
| `wyatt invite [--label <name>] [--days <n>]` | An invitation for one machine (default 7 days, at most 30). The text goes to stdout |
| `wyatt invitations` / `wyatt withdraw <key>` | Invitations made here; withdraw one not yet used |
| `wyatt remove-machine <name or id> [--accept-loss]` | Remove a machine. Refused while this machine is still copying a catalog the other may hold the only copy of, unless `--accept-loss` |
| `wyatt name-machine <name or id> <new name>` | Rename a machine |
| `wyatt owner-keys` | The owner keys, by label and fingerprint |
| `wyatt owner-grant --label <text> [--backup]` | A grant that makes whoever redeems it an owner (1 day). `--backup` never expires: a recovery key |
| `wyatt redeem-grant <grant>` | Make this machine an owner |
| `wyatt export-owner-key [--passphrase-file <f>]` / `import-owner-key` | Move this machine's owner key as text, locked with a passphrase |
| `wyatt remove-owner-key <fingerprint>` | Remove an owner key (never the last one) |
| `wyatt strands` | The catalogs: name, company, what each is for, and whether it is ready here |
| `wyatt found --name <name> [--purpose <text>]` | Found another, separate catalog |
| `wyatt use <name or id>` | Choose the catalog this machine works in, when there are several |
| `wyatt export [<file>]` | Export the catalog to YAML (stdout without a file) |
| `wyatt restore <file> [--yes]` | Restore an export into this catalog, which must have no families yet |
| `wyatt units`, `classes`, `operations`, `families`, `family <base>`, `parts [<base>]` | Read the catalog |

Add `--json` to any command for machine-readable output, and `--home <dir>` (or
`WYATT_HOME`) to use a folder other than `~/.wyatt`.

## Common tasks

**Make the installation safe.** Right after `init new`, make a recovery key and keep it
offline: `wyatt owner-grant --label "paper backup" --backup`. Whoever holds it can become an
owner, so print it rather than leaving it on a machine.

**Add a server for redundancy.** On an owner machine: `wyatt invite --label "closet server"`.
On the new server: `wyatt init join '<invitation>' --name "closet server" && wyatt serve`.
It copies every catalog and keeps it current.

**Move a server** (house to office, or onto new hardware). Invite the new one and start it.
If the old one held an owner key, give the new one owner rights too (`wyatt owner-grant` on
the old one, `wyatt redeem-grant` on the new one). Wait until `wyatt strands` on the new one
shows every catalog `ready`. Then, from the new one, `wyatt remove-machine "old server"` and,
if no one keeps it, `wyatt remove-owner-key <its fingerprint>`. No files are copied.

**Back up to a file.** `wyatt export acme-catalog.yaml` writes every record, with its
identifiers, part numbers, authors and dates. To restore after losing every machine:
`wyatt init new … --no-starter`, then `wyatt restore acme-catalog.yaml --yes`.

## Deploying on a Linux server, joined from elsewhere

A server on a Linux box behind a home or office router, and the web app on a desktop on
another network. Commands marked **admin** run as your own account (with sudo); the rest run as
the `wyatt` user (`sudo -iu wyatt`).

**You need:**
* The Linux box: systemd, git, and Node.js 22 or 24. A distribution's own Node is often older:
  check `node -v`, and if needed install it from nodesource.com or with nvm (as `wyatt`).
* The router: UPnP turned on (often a setting called UPnP or "automatic port forwarding"), or
  TCP ports 4101–4103 forwarded by hand to the Linux box.
* The desktop: Node.js 22 or 24, and a checkout of the **same commit** as the server.

1. **Account and code.**
   ```bash
   sudo corepack enable                                   # admin, once: provides yarn
   sudo useradd --create-home --shell /bin/bash wyatt    # admin
   sudo -iu wyatt
   git clone https://github.com/gotchoices/sereus-erp.git wyatterp && cd wyatterp
   yarn install && yarn build                             # answer Y if asked to download yarn
   mkdir -p ~/.local/bin
   ln -sf "$PWD/node_modules/.bin/wyatt" ~/.local/bin/wyatt   # the wyatt command, from anywhere
   exit                                                   # log in again, so ~/.local/bin is on the path:
   sudo -iu wyatt
   ```
2. **Set it up.** `--upnp` asks the router to forward the ports whenever the server runs.
   Add `--public <name>` if you have a DNS name for the router's address; without one, the
   address the router reports is advertised.
   ```bash
   wyatt init new --name "office server" --company "Acme" --upnp
   ```
3. **Try it in the foreground.**
   ```bash
   wyatt serve
   ```
   Within about 15 seconds it prints `router: forwarding every port`, then the ports and the
   public address. If it prints `router: not forwarding`, the next line says why and what to
   do. Either turn UPnP on in the router and try again, or forward TCP 4101–4103 by hand to the
   address it names; then, with the server stopped, edit `~/.wyatt/installation.json`: set
   `"upnp": false` and `"publicHosts": ["/ip4/<public address>"]` (or `["/dns4/<name>"]`).
   Stop it with Ctrl-C. If you tried it with `wyatt serve --upnp` rather than setting it up
   with `--upnp`, save it now (`"upnp": true` in `installation.json`): the service does not
   pass `--upnp`.
4. **Run it as a service.** A system unit, as here, or a user unit (see "A user service
   instead", below).
   ```bash
   wyatt service --system > ~/wyatt.service
   exit
   sudo cp ~wyatt/wyatt.service /etc/systemd/system/wyatt.service   # admin
   sudo systemctl daemon-reload && sudo systemctl enable --now wyatt  # admin
   sudo journalctl -u wyatt -f                                        # admin: its log
   ```
   If the box runs a firewall: `sudo ufw allow 4101:4103/tcp` (admin). UPnP forwards the
   router's ports, not the box's firewall.
5. **A recovery key, and an invitation.**
   ```bash
   sudo -iu wyatt
   wyatt status                                             # router: forwarding every port
   wyatt owner-grant --label "recovery" --backup            # print it, keep it offline
   wyatt invite --label "my desktop" > invite.txt
   ```
   If `invite` adds a note that the server has no public address yet, the invitation works only
   on the server's own network: fix forwarding first (`wyatt status`), then invite again.
6. **Join from the desktop.** In the desktop's checkout, at the server's commit:
   ```bash
   git pull && yarn install
   WYATT_HOME=~/.wyatt-trial yarn app
   ```
   It builds, then opens http://localhost:5180 in the browser. Choose **Join an existing installation**, name the desktop and
   paste the text of `invite.txt`. The catalog copies over and the app opens on it.
   `WYATT_HOME` picks a folder of its own, so a folder you already use is left alone.
7. **Check.** In the web app, Settings lists both machines. A family added in the web app
   appears on the server (`wyatt families`), and one added on the server appears in the web
   app.

The desktop needs no port forwarding: it reaches the server at its public address, and the
server reaches it through a relay slot the desktop holds on the server.

**A user service instead.** In place of step 4, the `wyatt` account can run the server as
its own systemd user unit, with no file under `/etc`. Turn on lingering first: without it a
user unit does not start at boot and stops when the user logs out.

```bash
sudo loginctl enable-linger wyatt                        # admin, once
sudo -iu wyatt
export XDG_RUNTIME_DIR=/run/user/$(id -u)                # a sudo login has no user bus without it
mkdir -p ~/.config/systemd/user
wyatt service > ~/.config/systemd/user/wyatt.service
systemctl --user daemon-reload && systemctl --user enable --now wyatt
journalctl --user -u wyatt -f                            # its log
```

(`sudo machinectl shell wyatt@` gives a login with the user bus already set, in place of
`sudo -iu wyatt` and the export.) Then go on with step 5. Use `systemctl --user` (stop,
restart, status) in place of `sudo systemctl` from then on, as the `wyatt` user. UPnP and the
firewall work the same as with a system unit.

The folder (`~/.wyatt`) holds the machine's identity and owner key: keep it private (it is
created readable only by its user). A lost server is replaced by inviting a new one, not by
restoring its folder.

**If it does not work:**
* `wyatt status` on the server shows the router's answer under `router:`, and the addresses it
  advertises under `reachable:`. One should be the public address or name.
* From the desktop, before joining: `nc -vz <public address> 4101` (and 4102, 4103) should
  say the connection succeeded. If not, the ports do not reach the server.
* No router answered: UPnP is off on the router. Turn it on, or forward the ports by hand.
* "Behind another NAT": the router's own address is not public (some providers, satellite or
  mobile links, or a second router). Nothing on this network can make the server reachable;
  it needs a machine with a public address (a small VPS) as the server instead.
* The router's public address can change (most home connections). The server notices within 30
  minutes and advertises the new one, but an invitation made before names the old one. A DNS
  name (`--public`, kept current by the router's dynamic DNS) avoids this.
* The join on the desktop gives up after 3 minutes with no machine answering: the server is
  not reachable from there. Check the above, and that both run the same commit. A join that
  fails sets nothing up: join again once it is fixed (with a new invitation if the server
  says the old one was used).

**Reachability.** Machines reach each other by any means libp2p offers (deployment.md §8). A
server with a public address and its three ports open is reachable from anywhere: the party on
4101 and 4102, and every catalog on 4103. Machines that cannot be dialed (a desktop behind a
router) reach the others through the server's relay. A machine no one can reach still works
alone, and syncs when it can.

## Upgrading

```bash
sudo -iu wyatt
cd wyatterp && git pull && yarn install && yarn build
exit
sudo systemctl restart wyatt        # admin
```

With a user unit, restart it as `wyatt` instead: `systemctl --user restart wyatt` (with
`XDG_RUNTIME_DIR` set, as above).

Upgrade every machine of the installation together: machines on different Sereus releases do
not sync with each other (each release names its SQL engine version in every transaction). A
newer catalog schema is applied by the first upgraded machine that opens the catalog. A machine
left on an older release then stops using that catalog, rather than undo the change, and
`wyatt status` says to update it.

A machine that stays off during an upgrade is fine: upgrade it before starting it again.

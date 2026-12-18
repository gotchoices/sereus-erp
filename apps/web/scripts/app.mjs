#!/usr/bin/env node
/**
 * `yarn app`: run WyattERP on this computer and open it in the browser. macOS, Linux and Windows.
 *
 *   yarn app                 build if needed, start, open http://localhost:5180
 *   yarn app --no-open       start without opening a browser
 *   yarn app --port 5181     another port (or PORT=5181)
 *
 * The data folder is WYATT_HOME, default `~/.wyatt-web`. Ctrl-C stops it; the machine then leaves
 * the installation until started again.
 *
 * One process serves the pages and runs this machine's Sereus node (src/lib/server/node.ts). It
 * listens on this computer only: the app has no login, so nothing else may reach it.
 *
 * The production build (`node build`) is used, not the development server. It is rebuilt first
 * when missing or older than the code: the whole workspace when a package's source is newer than
 * its build, else the web app alone. If the app already answers on the port, the browser is
 * opened on it and nothing else is started.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(web, '../..');
const argv = process.argv.slice(2);
const open = !argv.includes('--no-open');
const portArg = argv.indexOf('--port');
const port = Number(portArg >= 0 ? argv[portArg + 1] : process.env.PORT ?? 5180);
if (!Number.isInteger(port) || port < 1 || port > 65535) fail('--port takes a port number (1-65535).');

const url = `http://localhost:${port}`;
const probe = `http://127.0.0.1:${port}/`;

if (await answers()) {
	console.log(`WyattERP is already running at ${url}.`);
	if (open) openBrowser(url);
	process.exit(0);
}

buildIfStale();

process.env.WYATT_HOME ??= join(homedir(), '.wyatt-web');
process.env.HOST = '127.0.0.1'; // this computer only
process.env.PORT = String(port);
process.env.ORIGIN = url; // the address form posts come from
console.log(`WyattERP: data in ${process.env.WYATT_HOME}; starting at ${url} (Ctrl-C to stop)`);
await import(pathToFileURL(join(web, 'build', 'index.js')).href);

if (!(await answers(30_000))) fail(`the app did not answer at ${url} within 30 s.`);
console.log(`WyattERP is running at ${url}.`);
if (open) openBrowser(url);

// ── helpers ────────────────────────────────────────────────────────────────────

async function answers(waitMs = 0) {
	const deadline = Date.now() + waitMs;
	for (;;) {
		try {
			await fetch(probe, { redirect: 'manual', signal: AbortSignal.timeout(2_000) });
			return true;
		} catch {
			if (Date.now() >= deadline) return false;
			await new Promise((r) => setTimeout(r, 300));
		}
	}
}

/**
 * Newest modification time of the files under `paths` (0 when none exist). Tests and test
 * fixtures are skipped: no build emits them, so they would make a package look out of date forever.
 */
function newest(paths) {
	let t = 0;
	const visit = (p) => {
		if (!existsSync(p)) return;
		const s = statSync(p);
		if (!s.isDirectory()) return void (t = Math.max(t, s.mtimeMs));
		for (const e of readdirSync(p, { withFileTypes: true })) {
			if (e.name === 'node_modules' || e.name === '.svelte-kit' || e.name === 'paraglide' || e.name === 'testing' || e.name.startsWith('.')) continue;
			if (/\.(test|spec)\.[cm]?[jt]s$/.test(e.name)) continue;
			visit(join(p, e.name));
		}
	};
	for (const p of paths) visit(p);
	return t;
}

function buildIfStale() {
	const packages = readdirSync(join(root, 'packages')).map((n) => join(root, 'packages', n));
	const stalePackage = packages.some((p) => existsSync(join(p, 'src')) && newest([join(p, 'src'), join(p, 'package.json')]) > newest([join(p, 'dist')]));
	if (stalePackage) return yarn(['build'], 'building WyattERP (first run or after an update; a minute or two)');
	const built = newest([join(web, 'build', 'index.js')]);
	const sources = newest([join(web, 'src'), join(web, 'static'), join(web, 'messages'), join(web, 'project.inlang'), join(web, 'package.json'), join(web, 'svelte.config.js'), join(web, 'vite.config.ts'), ...packages.map((p) => join(p, 'dist'))]);
	if (sources > built) yarn(['workspace', '@wyatt/web', 'build'], 'building the web app (after an update; under a minute)');
}

function yarn(args, what) {
	console.log(`WyattERP: ${what}…`);
	const r = spawnSync('yarn', args, { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
	if (r.status !== 0) fail(`"yarn ${args.join(' ')}" failed${r.error ? `: ${r.error.message}` : ''}.`);
}

function openBrowser(target) {
	const [cmd, args] = process.platform === 'darwin' ? ['open', [target]]
		: process.platform === 'win32' ? ['cmd', ['/c', 'start', '', target]] // '' is the window title; Node quotes it as ""
		: ['xdg-open', [target]];
	try {
		const child = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true });
		child.on('error', () => console.log(`Open ${target} in your browser.`));
		child.unref();
	} catch {
		console.log(`Open ${target} in your browser.`);
	}
}

function fail(message) {
	console.error(`WyattERP: ${message}`);
	process.exit(1);
}

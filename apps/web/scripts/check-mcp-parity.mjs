#!/usr/bin/env node
/**
 * Parity between the screens and the agent tools (design/specs/domain/mcp.md §1, §7): every
 * form action a screen offers must be matched by a tool in src/lib/server/mcp/tools.ts (its
 * `actions`), unless its route is listed in NOT_FOR_AGENTS there; and every action a tool names
 * must exist. Run by `yarn test` in apps/web.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const routes = join(web, 'src/routes');
const toolsFile = readFileSync(join(web, 'src/lib/server/mcp/tools.ts'), 'utf8');

function* files(dir) {
	for (const e of readdirSync(dir)) {
		const p = join(dir, e);
		if (statSync(p).isDirectory()) yield* files(p);
		else if (e === '+page.server.ts') yield p;
	}
}

// Screen actions: the keys of `export const actions = { … }`, one per line at one tab.
const screen = new Set();
for (const file of files(routes)) {
	const src = readFileSync(file, 'utf8');
	const block = /export const actions[^=]*=\s*\{([\s\S]*?)\n\};/.exec(src)?.[1];
	if (!block) continue;
	const route = '/' + relative(routes, dirname(file)).split(sep).join('/');
	for (const m of block.matchAll(/^\t([A-Za-z_]\w*)\s*:/gm)) screen.add(`${route === '/' ? '' : route}?/${m[1]}`.replace(/^\/\?/, '/?'));
}

// Tool actions: every '<route>?/<action>' string in tools.ts, with FAMILY expanded.
const family = /const FAMILY = '([^']+)'/.exec(toolsFile)?.[1] ?? '';
const tool = new Set([...toolsFile.matchAll(/[`']([^`'\s]*\?\/\w+)[`']/g)].map((m) => m[1].replace('${FAMILY}', family)));
const excluded = [...toolsFile.matchAll(/^\t'([^']+)': 'mcp_excluded_/gm)].map((m) => m[1]);
const isExcluded = (a) => excluded.some((r) => a === r || a.startsWith(`${r}?`) || a.startsWith(`${r}/`));

const missing = [...screen].filter((a) => !tool.has(a) && !isExcluded(a)).sort();
const stale = [...tool].filter((a) => !screen.has(a)).sort();
for (const a of missing) console.error(`no agent tool for the screen action ${a} (add one in src/lib/server/mcp/tools.ts, or list its route in NOT_FOR_AGENTS)`);
for (const a of stale) console.error(`an agent tool names ${a}, which no screen offers`);
if (missing.length || stale.length) process.exit(1);
console.log(`mcp parity: ${screen.size} screen actions, ${tool.size} matched by tools, ${[...screen].filter(isExcluded).length} not for agents`);

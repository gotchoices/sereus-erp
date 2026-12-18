/**
 * Who may use the agent server (domain/mcp.md §3, §4): whether it is on, and the named access
 * keys. Kept in this machine's folder (`mcp.json`, owner-only), so it survives a restart; only a
 * hash of each key is stored, and the key itself is shown once when it is made. In memory mode
 * (`WYATT_DATA=memory`) it lives in the process.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dataMode } from '../data';
import { homeDir } from '../node';

export interface AccessKey {
	id: string;
	label: string;
	createdAt: string;
	lastUsedAt: string | null;
}

interface Stored extends AccessKey {
	hash: string;
}

interface AgentAccess {
	enabled: boolean;
	/** No key needed: any program on this computer may connect (domain/mcp.md §3). */
	open: boolean;
	keys: Stored[];
}

const FILE = 'mcp.json';
const MEMORY = Symbol.for('wyatt.web.mcp.access');
type Holder = { [MEMORY]?: AgentAccess };

/** Who an agent is when keyless access is on and it sent no (known) key. */
const OPEN: AccessKey = { id: 'open', label: 'no key', createdAt: '', lastUsedAt: null };

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

async function load(): Promise<AgentAccess> {
	if (dataMode === 'memory') return ((globalThis as Holder)[MEMORY] ??= { enabled: false, open: false, keys: [] });
	try {
		const s = JSON.parse(await readFile(join(homeDir(), FILE), 'utf8')) as Partial<AgentAccess>;
		return { enabled: !!s.enabled, open: !!s.open, keys: Array.isArray(s.keys) ? s.keys : [] };
	} catch {
		return { enabled: false, open: false, keys: [] };
	}
}

async function save(a: AgentAccess): Promise<void> {
	if (dataMode === 'memory') {
		(globalThis as Holder)[MEMORY] = a;
		return;
	}
	const file = join(homeDir(), FILE);
	await writeFile(`${file}.tmp`, JSON.stringify(a, null, 2) + '\n', { mode: 0o600 });
	await rename(`${file}.tmp`, file);
}

/** Whether the server is on, and the keys (without their secrets). */
export async function agentAccess(): Promise<{ enabled: boolean; open: boolean; keys: AccessKey[] }> {
	const a = await load();
	return { enabled: a.enabled, open: a.open, keys: a.keys.map(({ hash: _h, ...k }) => k) };
}

export async function setEnabled(enabled: boolean): Promise<void> {
	const a = await load();
	a.enabled = enabled;
	await save(a);
}

/** Turn keyless access on (which also turns the server on) or off. */
export async function setOpen(open: boolean): Promise<void> {
	const a = await load();
	a.open = open;
	if (open) a.enabled = true;
	await save(a);
}

/** A new key for one agent. The token is returned once and never stored. */
export async function addKey(label: string): Promise<{ key: AccessKey; token: string }> {
	const a = await load();
	const token = `wyatt_${randomBytes(24).toString('base64url')}`;
	const key: AccessKey = { id: randomBytes(6).toString('hex'), label, createdAt: new Date().toISOString(), lastUsedAt: null };
	a.keys.push({ ...key, hash: hash(token) });
	await save(a);
	return { key, token };
}

export async function removeKey(id: string): Promise<void> {
	const a = await load();
	a.keys = a.keys.filter((k) => k.id !== id);
	await save(a);
}

/** The key a request's bearer token belongs to, when the server is on; noting when it was used. */
export async function admit(authorization: string | null): Promise<AccessKey | 'off' | 'none' | 'unknown'> {
	const a = await load();
	if (!a.enabled) return 'off';
	if (!authorization?.trim()) return a.open ? OPEN : 'none';
	const token = /^Bearer\s+(\S+)$/i.exec(authorization.trim())?.[1];
	if (!token) return a.open ? OPEN : 'unknown';
	const h = Buffer.from(hash(token), 'hex');
	const found = a.keys.find((k) => {
		const kh = Buffer.from(k.hash, 'hex');
		return kh.length === h.length && timingSafeEqual(kh, h);
	});
	if (!found) return a.open ? OPEN : 'unknown';
	// Note the use at most once a minute, so a busy agent does not rewrite the file constantly.
	const now = Date.now();
	if (!found.lastUsedAt || now - Date.parse(found.lastUsedAt) > 60_000) {
		found.lastUsedAt = new Date(now).toISOString();
		await save(a);
	}
	const { hash: _h, ...key } = found;
	return key;
}

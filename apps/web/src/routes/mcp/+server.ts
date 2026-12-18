/**
 * The agent server's address, `/mcp` (domain/mcp.md §3): Streamable HTTP, stateless, for the
 * keys made in Settings (story settings-08). Off until the user turns it on.
 */
import type { RequestHandler } from './$types';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { admit } from '$lib/server/mcp/access';
import { agentServer } from '$lib/server/mcp/server';
import { m } from '$lib/i18n';

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
const local = (host: string) => LOCAL.has(host);
/** No Origin (an agent's own client), or a page of this app itself. */
const sameMachineOrigin = (origin: string | null) => {
	if (!origin) return true;
	try {
		return local(new URL(origin).hostname);
	} catch {
		return false;
	}
};

const refuse = (status: number, text: string) =>
	new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message: text }, id: null }), {
		status,
		headers: { 'content-type': 'application/json', ...(status === 401 ? { 'www-authenticate': 'Bearer' } : {}) },
	});

const handle: RequestHandler = async ({ request, url }) => {
	// Only requests addressed to this computer, and not from a web page on another site: a page
	// can reach localhost from the browser, and DNS rebinding can make another name point here.
	if (!local(url.hostname) || !sameMachineOrigin(request.headers.get('origin'))) return refuse(403, m.mcp_not_local());
	const who = await admit(request.headers.get('authorization'));
	if (who === 'off') return refuse(503, m.mcp_off());
	if (who === 'none') return refuse(401, m.mcp_no_key());
	if (who === 'unknown') return refuse(401, /<your/i.test(request.headers.get('authorization') ?? '') ? m.mcp_placeholder_key() : m.mcp_bad_key());
	const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
	const server = agentServer(url);
	await server.connect(transport);
	return transport.handleRequest(request);
};

export const GET = handle;
export const POST = handle;
export const DELETE = handle;

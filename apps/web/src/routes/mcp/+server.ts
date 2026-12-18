/**
 * The agent server's address, `/mcp` (domain/mcp.md §3): Streamable HTTP, stateless, for the
 * keys made in Settings (story settings-08). Off until the user turns it on.
 */
import type { RequestHandler } from './$types';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { admit } from '$lib/server/mcp/access';
import { agentServer } from '$lib/server/mcp/server';
import { m } from '$lib/i18n';

const refuse = (status: number, text: string) =>
	new Response(JSON.stringify({ jsonrpc: '2.0', error: { code: -32001, message: text }, id: null }), {
		status,
		headers: { 'content-type': 'application/json', ...(status === 401 ? { 'www-authenticate': 'Bearer' } : {}) },
	});

const handle: RequestHandler = async ({ request, url }) => {
	const who = await admit(request.headers.get('authorization'));
	if (who === 'off') return refuse(503, m.mcp_off());
	if (who === null) return refuse(401, m.mcp_no_key());
	const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
	const server = agentServer(url);
	await server.connect(transport);
	return transport.handleRequest(request);
};

export const GET = handle;
export const POST = handle;
export const DELETE = handle;

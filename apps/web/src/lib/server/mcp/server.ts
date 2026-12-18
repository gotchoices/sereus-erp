/**
 * The agent server (domain/mcp.md): tools, resources and the `orient` prompt over the
 * catalog this machine works in. A fresh server per request (stateless Streamable HTTP).
 */
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { glossarySections } from '$lib/glossary-index';
import { m, msg } from '$lib/i18n';
import { backendFor } from '../data';
import { glossaryText, guideText, instructions, summaryText, termText } from './texts';
import { Refusal, TOOLS } from './tools';

const allTerms = (): string[] => glossarySections.flatMap((s) => [...s.terms]);

export function agentServer(url: URL): McpServer {
	const server = new McpServer({ name: 'wyatt', title: 'WyattERP', version: '0.1.0' }, { instructions: instructions() });

	for (const t of TOOLS) {
		server.registerTool(
			t.name,
			{
				title: t.name,
				description: msg(`mcp_tool_${t.name}`),
				inputSchema: t.input,
				annotations: { readOnlyHint: t.readOnly, destructiveHint: !t.readOnly && !!t.destructive, openWorldHint: false },
			},
			async (args: Record<string, unknown>) => {
				try {
					const { catalog } = await backendFor(url);
					const result = await t.run({ catalog }, args ?? {});
					return { content: [{ type: 'text' as const, text: typeof result === 'string' ? result : JSON.stringify(result, null, 2) }] };
				} catch (e) {
					if (e instanceof Refusal) return { isError: true, content: [{ type: 'text' as const, text: e.message }] };
					console.error(`wyatt-web: agent tool ${t.name} failed:`, e);
					return { isError: true, content: [{ type: 'text' as const, text: m.error_unavailable() }] };
				}
			},
		);
	}

	const text = (uri: URL | string, body: string) => ({ contents: [{ uri: String(uri), mimeType: 'text/markdown', text: body }] });
	server.registerResource('guide', 'wyatt://guide', { title: m.guide_title(), description: m.mcp_res_guide(), mimeType: 'text/markdown' }, (uri) => text(uri, guideText()));
	server.registerResource('glossary', 'wyatt://glossary', { title: m.guide_terms_heading(), description: m.mcp_res_glossary(), mimeType: 'text/markdown' }, (uri) => text(uri, glossaryText()));
	server.registerResource(
		'term',
		new ResourceTemplate('wyatt://glossary/{term}', { list: () => ({ resources: allTerms().map((t) => ({ uri: `wyatt://glossary/${t}`, name: msg(`term_${t}`), mimeType: 'text/markdown' })) }) }),
		{ title: m.mcp_res_term_title(), description: m.mcp_res_term(), mimeType: 'text/markdown' },
		(uri, { term }) => text(uri, allTerms().includes(String(term)) ? termText(String(term)) : m.mcp_no_term({ term: String(term) })),
	);
	server.registerResource('summary', 'wyatt://catalog/summary', { title: m.mcp_res_summary_title(), description: m.mcp_res_summary(), mimeType: 'text/markdown' }, async (uri) => {
		const { catalog } = await backendFor(url);
		return text(uri, await summaryText(catalog));
	});
	server.registerResource(
		'family',
		new ResourceTemplate('wyatt://family/{base}', { list: undefined }),
		{ title: m.mcp_res_family_title(), description: m.mcp_res_family(), mimeType: 'application/json' },
		async (uri, { base }) => {
			const { catalog } = await backendFor(url);
			const tool = TOOLS.find((t) => t.name === 'family_get')!;
			try {
				const body = await tool.run({ catalog }, { base: decodeURIComponent(String(base)) });
				return { contents: [{ uri: String(uri), mimeType: 'application/json', text: JSON.stringify(body, null, 2) }] };
			} catch (e) {
				return text(uri, e instanceof Refusal ? e.message : m.error_unavailable());
			}
		},
	);

	server.registerPrompt('orient', { title: m.mcp_prompt_orient_title(), description: m.mcp_prompt_orient_description() }, () => ({
		messages: [{ role: 'user' as const, content: { type: 'text' as const, text: m.mcp_prompt_orient() } }],
	}));
	return server;
}

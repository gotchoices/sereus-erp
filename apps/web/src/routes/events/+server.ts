/**
 * Catalog changes for open pages (story product-06 step 7), as server-sent events: one
 * `catalog` event per change, and a comment every 25 s so proxies keep the stream open.
 */
import type { RequestHandler } from './$types';
import { onCatalogChange } from '$lib/server/live';

export const GET: RequestHandler = ({ request }) => {
	let stop = () => {};
	const body = new ReadableStream<string>({
		start(controller) {
			const send = (text: string) => {
				try {
					controller.enqueue(text);
				} catch {
					stop();
				}
			};
			const off = onCatalogChange(() => send('event: catalog\ndata: changed\n\n'));
			const beat = setInterval(() => send(': still here\n\n'), 25_000);
			stop = () => {
				off();
				clearInterval(beat);
			};
			request.signal.addEventListener('abort', () => {
				stop();
				try {
					controller.close();
				} catch {
					// already closed
				}
			});
			send(': connected\n\n');
		},
		cancel() {
			stop();
		},
	});
	return new Response(body.pipeThrough(new TextEncoderStream()), {
		headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' },
	});
};

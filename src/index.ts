/**
 * Welcome to Cloudflare Workers! This is your first worker.
 *
 * - Run `npm run dev` in your terminal to start a development server
 * - Open a browser tab at http://localhost:8787/ to see your worker in action
 * - Run `npm run deploy` to publish your worker
 *
 * Bind resources to your worker in `wrangler.jsonc`. After adding bindings, a type definition for the
 * `Env` object can be regenerated with `npm run cf-typegen`.
 *
 * Learn more at https://developers.cloudflare.com/workers/
 */

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === '/api/v3/images/generations') {
			let body: any;
			try {
				body = await request.json();
			} catch (err) {
				return new Response('Error: Invalid JSON body', { status: 400 });
			}

			const { prompt, image } = body || {};
			if (typeof prompt !== 'string' || typeof image !== 'string') {
				return new Response('Error: Missing or invalid prompt/image', { status: 400 });
			}

			const images: string[] = [];
			image.split('\n').forEach((item: string) => {
				const trimmed = item.trim();
				if (trimmed) {
					images.push('data:image/jpeg;base64,' + trimmed);
				}
			});

			const auth = request.headers.get('Authorization');
			if (!auth) {
				return new Response('Error: Unauthorized', { status: 401 });
			}

			try {
				const response = await fetch('https://ark.cn-beijing.volces.com/api/v3/images/generations', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						Authorization: auth,
					},
					body: JSON.stringify({
						prompt,
						image: images,
						model: 'doubao-seedream-4-0-250828',
						size: '2K',
						// response_format: 'b64_json',
						watermark: false,
					}),
				});

				if (!response.ok) {
					return new Response('Error: Upstream API failed', { status: response.status });
				}

				let res: any;
				try {
					res = await response.json();
				} catch (err) {
					return new Response('Error: Invalid upstream response', { status: 502 });
				}

				const imageUrl = res?.data?.[0]?.url;
				if (typeof imageUrl !== 'string' || !imageUrl) {
					return new Response('Error: No image data found', { status: 500 });
				}

				return new Response(imageUrl, { status: 200 });
			} catch (error) {
				return new Response('Error: ' + ((error as Error)?.message || 'Unknown error'), { status: 500 });
			}
		}

		return new Response('Hello World!');
	},
} satisfies ExportedHandler<Env>;

import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// Every text the app shows is a message (design/specs/web/global/ui.md, "Language").
		// English only for now, so the locale is always the base locale.
		// One output layout for dev, build and `yarn i18n`: plain files, so a build never leaves the
		// running dev server pointing at modules it cannot load.
		paraglideVitePlugin({ project: './project.inlang', outdir: './src/lib/paraglide', strategy: ['baseLocale'], outputStructure: 'message-modules' }),
		sveltekit(),
	],
	// Our own packages go through Vite rather than Node's module cache, so a rebuilt
	// @wyatt/core (yarn build) reaches the running dev server without a restart. The Sereus
	// stack stays external: the node started by src/lib/server/node.ts keeps running.
	ssr: { noExternal: [/^@wyatt\//] },
});

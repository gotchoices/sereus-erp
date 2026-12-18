<script lang="ts">
	/**
	 * Guide (design/generated/web/screens/Guide.md): the path from nothing to a part, a worked
	 * example (`a:chan`) shown with the same components as the screens, and every glossary term.
	 * Help marks across the app link here (`/guide#<term>`).
	 */
	import type { PageData } from './$types';
	import Definition from '$lib/components/Definition.svelte';
	import Partname from '$lib/components/Partname.svelte';
	import { glossarySections } from '$lib/glossary-index';
	import { hasMsg, m, msg, rich } from '$lib/i18n';
	import { exampleChannel, exampleComponents, onlyLines, onlyParameters, onlyRouting } from '$lib/guide-example';
	import { familiesHref, referenceHref } from '$lib/links';
	import { pattern } from '$lib/partname';

	let { data }: { data: PageData } = $props();
	const keep = $derived(data.keep);
	const chan = exampleChannel();
	const parts = exampleComponents();
	const components = Object.fromEntries(parts.map((p) => [p.base, { unitCode: p.unitCode, description: p.description }]));
	const operations = { cut: m.guide_ex_op_cut(), drill: m.guide_ex_op_drill(), assy: m.guide_ex_op_assy() };
	const path = $derived([
		{ title: m.guide_path_1_title(), text: m.guide_path_1_text(), link: referenceHref(keep), where: m.guide_path_1_where() },
		{ title: m.guide_path_2_title(), text: m.guide_path_2_text(), link: `${familiesHref(keep)}${keep ? '&' : '?'}new=1`, where: m.guide_path_2_where() },
		{ title: m.guide_path_3_title(), text: m.guide_path_3_text(), link: null, where: m.guide_path_3_where() },
		{ title: m.guide_path_4_title(), text: m.guide_path_4_text(), link: null, where: m.guide_path_3_where() },
		{ title: m.guide_path_5_title(), text: m.guide_path_5_text(), link: null, where: m.guide_path_3_where() },
		{ title: m.guide_path_6_title(), text: m.guide_path_6_text(), link: null, where: m.guide_path_6_where() },
		{ title: m.guide_path_7_title(), text: m.guide_path_7_text(), link: null, where: m.guide_path_7_where() },
		{ title: m.guide_path_8_title(), text: m.guide_path_8_text(), link: null, where: m.guide_path_8_where() },
	]);
</script>

<svelte:head><title>{m.guide_title()} · WyattERP</title></svelte:head>

<article>
	<h1>{m.guide_title()}</h1>
	<p class="lead">{@html rich(m.guide_intro())}</p>
	<nav class="toc" aria-label={m.guide_contents()}>
		<a href="#path">{m.guide_path_heading()}</a> · <a href="#example">{m.guide_example_heading()}</a> · <a href="#terms">{m.guide_terms_heading()}</a>
	</nav>

	<section id="path">
		<h2>{m.guide_path_heading()}</h2>
		<p>{@html rich(m.guide_path_intro())}</p>
		<ol class="path">
			{#each path as s, i (i)}
				<li>
					<strong>{s.title}</strong> {@html rich(s.text)}
					<span class="where">{#if s.link}<a href={s.link}>{s.where}</a>{:else}{@html rich(s.where)}{/if}</span>
				</li>
			{/each}
		</ol>
	</section>

	<section id="example">
		<h2>{m.guide_example_heading()}</h2>
		<p>{@html rich(m.guide_example_intro())}</p>

		<h3>{m.guide_ex_step_components()}</h3>
		<p>{@html rich(m.guide_ex_step_components_text())}</p>
		<table class="narrow">
			<thead><tr><th>{m.col_family()}</th><th>{m.col_description()}</th><th>{m.col_unit()}</th><th>{m.def_partnames()}</th></tr></thead>
			<tbody>
				{#each parts as p (p.base)}
					<tr><td class="mono">{p.base}</td><td>{p.description}</td><td class="mono">{p.unitCode}</td><td><code>{pattern(p.base, p.parameters)}</code></td></tr>
				{/each}
			</tbody>
		</table>

		<h3>{m.guide_ex_step_family()}</h3>
		<p>{@html rich(m.guide_ex_step_family_text())}</p>
		<dl class="fields">
			<dt>{m.field_name()}</dt><dd class="mono">a:chan</dd>
			<dt>{m.field_unit()}</dt><dd><span class="mono">ea</span> <span class="muted">({m.guide_ex_each()})</span></dd>
			<dt>{m.field_description()}</dt><dd>{m.guide_ex_channel()}</dd>
		</dl>

		<h3>{m.guide_ex_step_parameters()}</h3>
		<p>{@html rich(m.guide_ex_step_parameters_text())}</p>
		<div class="shown"><Definition v={onlyParameters(chan)} base="a:chan" showMissing={false} links={false} /></div>

		<h3>{m.guide_ex_step_lines()}</h3>
		<p>{@html rich(m.guide_ex_step_lines_text())}</p>
		<div class="shown"><Definition v={onlyLines(chan)} base="a:chan" {components} showMissing={false} links={false} /></div>

		<h3>{m.guide_ex_step_routing()}</h3>
		<p>{@html rich(m.guide_ex_step_routing_text())}</p>
		<div class="shown"><Definition v={onlyRouting(chan)} base="a:chan" {operations} showMissing={false} links={false} /></div>

		<h3>{m.guide_ex_step_release()}</h3>
		<p>{@html rich(m.guide_ex_step_release_text())}</p>

		<h3>{m.guide_ex_step_approve()}</h3>
		<p>{@html rich(m.guide_ex_step_approve_text())}</p>
		<p class="shown"><Partname partname="a:chan(1200,6,75)" params={['1200', '6', '75']} parameters={chan.parameters} /> <span class="muted">· {m.part_no_number()}</span></p>
		<p>{@html rich(m.guide_ex_step_number_text())}</p>

		<p class="try">{@html rich(m.guide_ex_try())}</p>
	</section>

	<section id="terms">
		<h2>{m.guide_terms_heading()}</h2>
		{#each glossarySections as s (s.id)}
			<h3>{msg(`glossary_${s.id}`)}</h3>
			<dl class="terms">
				{#each s.terms as t (t)}
					<dt id={t}>{msg(`term_${t}`)}</dt>
					<dd>
						{@html rich(msg(`term_${t}_text`))}
						{#if hasMsg(`term_${t}_example`)}<span class="example">{@html rich(msg(`term_${t}_example`))}</span>{/if}
					</dd>
				{/each}
			</dl>
		{/each}
	</section>
</article>

<style>
	article { max-width: 60rem; line-height: 1.5; }
	.lead { font-size: 1.05rem; }
	.toc { margin-bottom: 1rem; }
	section { margin-top: 1.75rem; }
	h2 { font-size: 1.25rem; margin: 0 0 0.5rem; }
	h3 { font-size: 1.05rem; margin: 1.25rem 0 0.35rem; }
	.path li { margin-bottom: 0.4rem; }
	.where { display: block; font-size: 0.9rem; color: var(--text-2); }
	.shown { padding: 0.25rem 0.75rem 0.5rem; border: 1px solid var(--border); border-radius: 6px; }
	table.narrow { width: auto; }
	dl.fields { display: grid; grid-template-columns: max-content 1fr; gap: 0.2rem 1rem; margin: 0; }
	dl.fields dt { color: var(--text-2); }
	dl.fields dd { margin: 0; }
	dl.terms dt { font-weight: 600; margin-top: 0.6rem; scroll-margin-top: 1rem; }
	dl.terms dt:target { background: var(--highlight); }
	dl.terms dd { margin: 0.1rem 0 0 0; }
	.example { display: block; color: var(--text-2); font-style: italic; }
	.try { margin-top: 1.25rem; padding: 0.45rem 0.75rem; border-left: 3px solid var(--accent); background: var(--note-bg); }
</style>

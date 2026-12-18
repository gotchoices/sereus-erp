<script lang="ts">
	/** Parameters, in partname order (DraftEditor consolidation, "Parameters"). */
	import type { ParameterDef, Unit } from '@wyatt/core/catalog';
	import Term from '$lib/components/Term.svelte';
	import { m, rich } from '$lib/i18n';
	import { move, newParameter } from '$lib/draft';
	import { pattern } from '$lib/partname';
	import { paramType } from '$lib/words';

	let { parameters = $bindable(), units, base, released = false }: { parameters: ParameterDef[]; units: Unit[]; base: string; released?: boolean } = $props();
	const problem = (p: ParameterDef): string | null => {
		if (!p.var.trim()) return m.draft_param_needs_name();
		if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(p.var)) return m.rule_ParameterVarFormat();
		if (parameters.filter((q) => q.var === p.var).length > 1) return m.draft_param_twice();
		if (p.type === 'enum' && p.allowed.length === 0) return m.draft_param_needs_choices();
		if (p.type === 'num' && !p.unitCode) return m.draft_param_needs_unit();
		if (p.type === 'num' && p.min !== null && p.max !== null && Number(p.min) > Number(p.max)) return m.rule_ParameterRange();
		return null;
	};
	function add(): void {
		parameters.push(newParameter());
	}
</script>

{#if parameters.length === 0}
	<p class="empty">{@html rich(m.draft_params_empty())} <button type="button" class="primary" onclick={add}>{m.draft_params_add_first()}</button></p>
{:else}
	<p class="pattern"><Term id="partname">{m.def_partnames()}</Term>: <code>{pattern(base, parameters)}</code> <span class="muted small">{m.draft_params_pattern_hint()}</span></p>
	{#if released}<p class="muted small">{m.draft_params_reorder_warning()}</p>{/if}
	<table class="edit">
		<thead>
			<tr>
				<th></th><th>{m.col_name()}</th><th><Term id="parameter_type">{m.col_type()}</Term></th><th><Term id="unit">{m.col_unit()}</Term></th>
				<th>{m.col_meaning()}</th><th><Term id="default">{m.col_default()}</Term></th><th>{m.col_min()}</th><th>{m.col_max()}</th><th></th>
			</tr>
		</thead>
		<tbody>
			{#each parameters as p, i (i)}
				{@const issue = problem(p)}
				<tr>
					<td class="order">{i + 1}</td>
					<td>
						<input class="mono short" bind:value={p.var} aria-label={m.col_name()} placeholder="L" />
					</td>
					<td>
						<select bind:value={p.type} aria-label={m.col_type()}>
							<option value="num">{paramType('num')}</option><option value="enum">{paramType('enum')}</option><option value="str">{paramType('str')}</option>
						</select>
					</td>
					<td>
						{#if p.type === 'num'}
							<select bind:value={p.unitCode} aria-label={m.col_unit()}>
								<option value={null}>{m.draft_choose()}</option>
								{#each units as u (u.code)}<option value={u.code}>{u.code}: {u.name}</option>{/each}
							</select>
						{/if}
					</td>
					<td><input bind:value={p.description} aria-label={m.col_meaning()} placeholder={m.draft_param_meaning_placeholder()} /></td>
					<td><input class="mono short" bind:value={p.defaultValue} aria-label={m.col_default()} /></td>
					<td>{#if p.type === 'num'}<input class="short" type="number" step="any" bind:value={p.min} aria-label={m.col_min()} />{/if}</td>
					<td>{#if p.type === 'num'}<input class="short" type="number" step="any" bind:value={p.max} aria-label={m.col_max()} />{/if}</td>
					<td class="row-tools">
						<button type="button" onclick={() => move(parameters, i, -1)} disabled={i === 0} aria-label={m.move_up()} title={m.move_up()}>↑</button>
						<button type="button" onclick={() => move(parameters, i, 1)} disabled={i === parameters.length - 1} aria-label={m.move_down()} title={m.move_down()}>↓</button>
						<button type="button" onclick={() => parameters.splice(i, 1)} aria-label={m.remove()} title={m.remove()}>✕</button>
					</td>
				</tr>
				{#if p.type === 'enum'}
					<tr class="sub">
						<td></td>
						<td colspan="8">
							<span class="muted">{m.draft_param_choices()}</span>
							{#each p.allowed as a, j (j)}
								<span class="chip">
									<input class="mono tiny" bind:value={a.value} aria-label={m.draft_param_choice_value()} placeholder="75" />
									<input class="mid" bind:value={a.description} aria-label={m.draft_param_choice_meaning()} placeholder="75 mm" />
									<button type="button" onclick={() => p.allowed.splice(j, 1)} aria-label={m.remove()}>✕</button>
								</span>
							{/each}
							<button type="button" onclick={() => p.allowed.push({ value: '', description: '' })}>{m.draft_param_add_choice()}</button>
						</td>
					</tr>
				{/if}
				{#if issue}<tr class="sub issue"><td></td><td colspan="8" class="error small">{issue}</td></tr>{/if}
			{/each}
		</tbody>
	</table>
	<p class="muted small">{@html rich(m.draft_params_types_hint())}</p>
	<button type="button" onclick={add}>{m.draft_params_add()}</button>
{/if}

<style>
	.empty { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; }
	.pattern { margin: 0 0 0.3rem; }
	tr.issue td { border-bottom: none; padding-top: 0; }
</style>

<script lang="ts">
	/**
	 * A change that cannot be undone, confirmed in place: the first click says what will happen
	 * (global/ui.md, "Messages"), the second submits. No browser dialogs.
	 */
	import { m } from '$lib/i18n';

	let { label, confirm, warning = null, formaction }: { label: string; confirm: string; warning?: string | null; formaction: string } = $props();
	let asking = $state(false);
</script>

{#if asking}
	<span class="ask" role="alert">
		{#if warning}<span class="warning">{warning}</span>{/if}
		<button type="submit" {formaction} class="danger">{confirm}</button>
		<button type="button" onclick={() => (asking = false)}>{m.cancel()}</button>
	</span>
{:else}
	<button type="button" onclick={() => (asking = true)}>{label}</button>
{/if}

<style>
	.ask {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.4rem;
	}
	.warning {
		font-size: 0.9rem;
	}
	.danger {
		color: var(--danger);
	}
</style>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, enrichmentJobName, retryEnrichment } from '$lib/data/contacts.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';

	// The job behind the active ?job= filter — the banner only concerns
	// failed ones, where the table alone can't explain the missing data.
	const job = $derived(
		db.enrichments.find((candidate) => candidate.id === enrichmentUi.selectedJobId)
	);

	function retry() {
		if (!job) return;
		const next = retryEnrichment(job);
		// Follow the fresh run: the table's job filter (and the ?job= URL
		// param, via the leads layout) switches to it.
		enrichmentUi.selectedJobId = next.id;
		toast.success('Enrichment restarted', {
			description: 'The job is running again on the same people.'
		});
	}
</script>

{#if job?.status === 'failed'}
	<div
		class="mx-3 mb-3 flex shrink-0 items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 py-2 pr-2 pl-3"
	>
		<Icon name="error" class="text-base text-red-400" />
		<p class="min-w-0 flex-1 truncate text-sm text-red-800">
			<span class="font-medium">{enrichmentJobName(job)} failed</span>
			<span class="opacity-80">
				— these people weren't enriched. Retry the job, or a single person from its cells.
			</span>
		</p>
		<Button variant="outline" size="xs" class="shrink-0 bg-white" onclick={retry}>
			<Icon name="play_arrow" class="text-[16px] opacity-60" />
			Retry enrichment
		</Button>
	</div>
{/if}

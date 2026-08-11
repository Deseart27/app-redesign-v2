<script lang="ts">
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import EnrichmentFilterButton from '../../(components)/enrichment-filter-button.svelte';
	import { EnrichmentFilters } from '../../(components)/enrichment-filters.svelte';
	import EnrichmentTimeline from '../../(components)/enrichment-timeline.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { getSurface, scopedJobs } from './surface';

	const surface = getSurface();

	// "Stats & history in table header" design: the enrichments sidebar is
	// gone entirely, so the job history lives behind this header button.
	const filters = new EnrichmentFilters();

	const jobs = $derived(scopedJobs(surface, page.params.listId));

	// A job filter picked on another page could silently keep filtering the
	// table here, so drop it when the job isn't in this page's history.
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId && !jobs.some((job) => job.id === jobId)) {
			enrichmentUi.selectedJobId = null;
		}
	});

	let open = $state(false);

	// Picking a job filters the table behind the popover — close it so the
	// result is visible. Clearing the filter keeps it open (the user is
	// likely still browsing the history).
	let lastJobId = enrichmentUi.selectedJobId;
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId !== lastJobId) {
			lastJobId = jobId;
			if (jobId !== null) open = false;
		}
	});
</script>

<Popover.Root bind:open>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props: tooltipProps })}
				<Popover.Trigger {...tooltipProps}>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon-sm"
							class="relative"
							aria-label="Enrichment history"
						>
							<Icon name="history" class="text-[18px] text-fe-grey-600" />
							{#if enrichmentUi.selectedJobId}
								<span class="absolute top-0 right-0 size-2 rounded-full bg-fe-brand-600"></span>
							{/if}
						</Button>
					{/snippet}
				</Popover.Trigger>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content side="bottom">Enrichment history</Tooltip.Content>
	</Tooltip.Root>

	<Popover.Content align="start" class="flex w-80 flex-col gap-0 overflow-hidden p-0">
		<div class="flex h-11 shrink-0 items-center gap-1 border-b border-border pr-2 pl-3">
			<h2 class="min-w-0 flex-1 text-sm font-medium text-fe-grey-900">Enrichments</h2>
			<EnrichmentFilterButton {jobs} {filters} />
		</div>
		<div class="max-h-[min(560px,60vh)] overflow-y-auto">
			<EnrichmentTimeline {jobs} {filters} showFilterBar={false} class="pt-1.5" />
		</div>
	</Popover.Content>
</Popover.Root>

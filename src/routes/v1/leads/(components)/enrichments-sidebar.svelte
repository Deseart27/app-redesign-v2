<script lang="ts">
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { jobUpdatedAt } from '$lib/data/contacts.svelte';
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
	import EnrichmentFilterButton from '../../(components)/enrichment-filter-button.svelte';
	import { EnrichmentFilters } from '../../(components)/enrichment-filters.svelte';
	import EnrichmentTimeline from '../../(components)/enrichment-timeline.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import { getSurface } from './surface';

	const surface = getSurface();

	// In the "Stats in table header" design the sidebar is narrower-feeling
	// (history only), so the filters collapse into one header button instead
	// of the inline pill row.
	const filters = new EnrichmentFilters();
	const filtersInHeader = $derived(prototypeSettings.enrichmentDesign === 'header');

	// Newest first. Jobs and lists are only related through their people:
	// the all-people page shows every job, a list page shows the jobs at
	// least one of its members went through.
	const jobs = $derived.by(() => {
		const listId = page.params.listId;
		const inList = listId
			? new Set(
					surface.contacts.flatMap((contact) =>
						contact.listIds.includes(listId) ? contact.enrichmentIds : []
					)
				)
			: null;
		return surface.jobs
			.filter((job) => !inList || inList.has(job.id))
			.sort((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime());
	});

	// A job filter picked on another page could silently keep filtering the
	// table here, so drop it when the job isn't shown in this sidebar.
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId && !jobs.some((job) => job.id === jobId)) {
			enrichmentUi.selectedJobId = null;
		}
	});
</script>

<!-- Width and left divider come from the resizable pane wrapping this.
     When collapsed, the leads header's sparkle button brings it back. -->
<aside class="flex w-full min-w-0 flex-col">
	<!-- Fixed h-14 keeps the bottom border flush with the leads header's. -->
	<div class="flex h-14 shrink-0 items-center gap-1 border-b border-border px-3">
		<h2 class="min-w-0 flex-1 text-sm font-medium text-grey-900">Enrichments</h2>
		{#if filtersInHeader}
			<EnrichmentFilterButton {jobs} {filters} />
		{/if}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon-sm"
						aria-label="Hide enrichments"
						onclick={() => (enrichmentUi.collapsed = true)}
					>
						<Icon name="menu_open" class="rotate-180 text-[18px] text-grey-600" />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content side="bottom">Hide the enrichments panel</Tooltip.Content>
		</Tooltip.Root>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<!-- In the "Stats in table header" design the stats move under the
		     leads header, leaving the sidebar to the enrichment history. -->
		{#if prototypeSettings.enrichmentDesign === 'sidebar'}
			<EnrichmentAnalytics />
		{/if}

		<EnrichmentTimeline {jobs} {filters} showFilterBar={!filtersInHeader} />
	</div>
</aside>

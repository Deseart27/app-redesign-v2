<script lang="ts">
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db } from '$lib/data/contacts.svelte';
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
	import EnrichmentJobList from '../../(components)/enrichment-job-list.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';

	// Newest first. Jobs and lists are only related through their people:
	// the all-people page shows every job, a list page shows the jobs at
	// least one of its members went through.
	const jobs = $derived.by(() => {
		const listId = page.params.listId;
		const inList = listId
			? new Set(
					db.contacts.flatMap((contact) =>
						contact.listIds.includes(listId) ? contact.enrichmentIds : []
					)
				)
			: null;
		return db.enrichments
			.filter((job) => !inList || inList.has(job.id))
			.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
	<div class="flex h-14 shrink-0 items-center justify-between border-b border-grey-200 px-3">
		<h2 class="text-sm font-medium text-grey-900">Details</h2>
		<Button
			variant="ghost"
			size="icon-sm"
			aria-label="Hide enrichments"
			onclick={() => (enrichmentUi.collapsed = true)}
		>
			<Icon name="menu_open" class="rotate-180 text-[18px] text-grey-600" />
		</Button>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<EnrichmentAnalytics />

		<section class="flex flex-col px-2 py-4">
			<h3
				class="px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
			>
				Enrichment Jobs
			</h3>

			{#if jobs.length === 0}
				<p class="px-2.5 py-4 text-center text-sm text-grey-600">
					No one in this list has been enriched yet.
				</p>
			{/if}
			<EnrichmentJobList {jobs} />
		</section>
	</div>
</aside>

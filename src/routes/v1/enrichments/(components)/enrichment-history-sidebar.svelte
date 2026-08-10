<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, jobUpdatedAt } from '$lib/data/contacts.svelte';
	import EnrichmentTimeline from '../../(components)/enrichment-timeline.svelte';

	// Newest first — the page shows every job in the workspace. Filtering and
	// date grouping come from the timeline, same as the Leads sidebar.
	const jobs = $derived(
		[...db.enrichments].sort(
			(a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime()
		)
	);
</script>

<!-- Width and right divider come from the resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
		<!-- <Icon name="history" class="text-fe-grey-600" /> -->
		<h2 class="text-sm font-medium text-fe-grey-900">Enrichments</h2>
		<Button
			variant="secondary"
			size="sm"
			class="ml-auto bg-fe-brand-50 text-primary hover:bg-fe-brand-100 hover:text-primary"
			href="/v1/enrichments"
		>
			<Icon name="add" class="opacity-75" />
			New enrichment
		</Button>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<EnrichmentTimeline {jobs} />
	</div>
</aside>

<script lang="ts">
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db } from '$lib/data/contacts.svelte';
	import EnrichmentTimeline from '../../(components)/enrichment-timeline.svelte';

	// Newest first — the page shows every job in the workspace. Filtering and
	// date grouping come from the timeline, same as the Leads sidebar.
	const jobs = $derived(
		[...db.enrichments].sort(
			(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
		)
	);
</script>

<!-- Width and right divider come from the resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-grey-200 px-3">
		<Icon name="history" class="text-grey-600" />
		<h2 class="text-sm font-medium text-grey-900">Enrichment history</h2>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<EnrichmentTimeline {jobs} />
	</div>
</aside>

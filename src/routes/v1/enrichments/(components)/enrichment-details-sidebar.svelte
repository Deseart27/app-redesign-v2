<script lang="ts">
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
</script>

<!-- Analytics for the selected job — width and left divider come from the
     resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<div class="flex h-14 shrink-0 items-center gap-1 border-b border-border px-3">
		<h2 class="min-w-0 flex-1 text-sm font-medium text-fe-grey-900">Details</h2>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<EnrichmentAnalytics />
	</div>
</aside>

<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
</script>

<!-- Analytics for the selected job — width and left divider come from the
     resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<div class="flex h-14 shrink-0 items-center gap-1 border-b border-grey-200 px-3">
		<h2 class="min-w-0 flex-1 text-sm font-medium text-grey-900">Details</h2>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon-sm"
						aria-label={enrichmentUi.metricsView === 'donut'
							? 'Show metrics as bar charts'
							: 'Show metrics as donut charts'}
						onclick={() =>
							(enrichmentUi.metricsView = enrichmentUi.metricsView === 'donut' ? 'bars' : 'donut')}
					>
						<Icon
							name={enrichmentUi.metricsView === 'donut' ? 'bar_chart' : 'pie_chart'}
							class="text-base text-grey-600"
						/>
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content side="bottom">
				{enrichmentUi.metricsView === 'donut'
					? 'Show metrics as bar charts'
					: 'Show metrics as donut charts'}
			</Tooltip.Content>
		</Tooltip.Root>
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<EnrichmentAnalytics />
	</div>
</aside>

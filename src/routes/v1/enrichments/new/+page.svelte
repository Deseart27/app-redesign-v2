<script lang="ts">
	import { goto } from '$app/navigation';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import EnrichmentWizard from '../(components)/enrichment-wizard.svelte';
</script>

<svelte:head>
	<title>New enrichment — FullEnrich</title>
</svelte:head>

<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	class="mb-3 flex h-[calc(100dvh-68px)] flex-col overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<header class="flex h-14 shrink-0 items-center gap-1 border-b border-grey-200 px-3">
		<Button variant="ghost" size="icon-sm" href="/v1/enrichments" aria-label="Back to enrichments">
			<Icon name="arrow_back" class="text-[18px] text-grey-600" />
		</Button>
		<h1 class="px-1 text-lg font-medium text-grey-900">New enrichment</h1>
	</header>

	<div class="min-h-0 flex-1 overflow-y-auto">
		<div class="mx-auto w-full max-w-xl px-4 py-8">
			<EnrichmentWizard
				onStarted={(job) => {
					enrichmentUi.selectedJobId = job.id;
					goto('/v1/enrichments');
				}}
			/>
		</div>
	</div>
</div>

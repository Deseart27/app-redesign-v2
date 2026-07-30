<script lang="ts">
	import SearchSkeleton from '../search/(components)/search-skeleton.svelte';
	import EnrichmentHomeCard from './(components)/enrichment-home-card.svelte';
</script>

<svelte:head>
	<title>Enrichments — FullEnrich</title>
</svelte:head>

<!-- Always the starter view: skeleton backdrop + floating card linking into
     the new-enrichment wizard. Running jobs are followed from Contacts,
     where the table filters by job and the timeline tracks progress. -->
<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	class="mb-3 flex h-[calc(100dvh-68px)] overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<div class="relative flex min-h-0 flex-1 flex-col">
		<SearchSkeleton />
		<EnrichmentHomeCard />
	</div>
</div>

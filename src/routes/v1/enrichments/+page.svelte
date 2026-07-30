<script lang="ts">
	import EnrichmentsHome from './(components)/enrichments-home.svelte';
</script>

<svelte:head>
	<title>Enrichments — FullEnrich</title>
</svelte:head>

<!-- Home: CTAs on top, the enrichment history below — like the production
     app. Opening a job navigates to /v1/enrichments/[jobId]. -->
<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	class="mb-3 flex h-[calc(100dvh-68px)] overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<EnrichmentsHome />
</div>

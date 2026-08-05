<script lang="ts">
	import EnrichmentsHome from './(components)/enrichments-home.svelte';
</script>

<svelte:head>
	<title>Enrichments — FullEnrich</title>
</svelte:head>

<!-- Home: CTAs on top, the enrichment history below — like the production
     app. Opening a job navigates to /v1/enrichments/[jobId]. -->
<!-- --page-offset = surrounding chrome, set by the v1 layout per nav design
     (68px navbar: 56px top nav + 12px bottom margin; 24px sidebar). -->
<div
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	<EnrichmentsHome />
</div>

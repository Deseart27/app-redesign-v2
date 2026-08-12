<script lang="ts">
	let { children } = $props();
</script>

<svelte:head>
	<title>CRM Enrichments — FullEnrich</title>
</svelte:head>

<!-- CRM Enrichments is a pure automation control center — no contacts table or panes. -->
<div
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	{@render children()}
</div>

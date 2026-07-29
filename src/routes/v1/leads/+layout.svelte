<script lang="ts">
	import { page } from '$app/state';
	import * as Resizable from '$lib/components/ui/resizable';
	import { basePath, db } from '$lib/data/contacts.svelte';
	import EnrichmentsSidebar from './(components)/enrichments-sidebar.svelte';
	import { enrichmentUi } from '../(components)/enrichments-state.svelte';
	import ListsSidebar from './(components)/lists-sidebar.svelte';

	let { children } = $props();

	// Enrichment jobs are people-only for now, so the panel hides on companies.
	// It also stays hidden until the workspace has run at least one enrichment,
	// and starts collapsed by default — the header button expands it.
	const isPeopleSection = $derived(!page.url.pathname.startsWith(basePath('company')));
	const hasEnrichments = $derived(db.enrichments.length > 0);

	// PaneForge sizes panes in percentages; measuring the container lets us
	// express the sidebars' default/min/max widths in pixels instead.
	let containerWidth = $state(0);
	function toPercent(px: number, fallback: number): number {
		return containerWidth > 0 ? (px / containerWidth) * 100 : fallback;
	}

	const SIDEBAR = { default: 300, min: 220, max: 400 };
	// Fallbacks (used before the first measure, e.g. during SSR) assume a
	// ~1440px-wide container.
	const FALLBACK = { default: 21, min: 15, max: 28 };
</script>

<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	bind:clientWidth={containerWidth}
	class="mb-3 flex h-[calc(100dvh-68px)] overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<Resizable.PaneGroup direction="horizontal" class="min-w-0 flex-1">
		<Resizable.Pane
			order={1}
			defaultSize={toPercent(SIDEBAR.default, FALLBACK.default)}
			minSize={toPercent(SIDEBAR.min, FALLBACK.min)}
			maxSize={toPercent(SIDEBAR.max, FALLBACK.max)}
			class="flex"
		>
			<ListsSidebar />
		</Resizable.Pane>
		<Resizable.Handle />
		<Resizable.Pane order={2} class="flex min-w-0 flex-col">
			{@render children()}
		</Resizable.Pane>
		{#if isPeopleSection && hasEnrichments && !enrichmentUi.collapsed}
			<Resizable.Handle />
			<!-- The details sidebar opens at its narrowest allowed width. -->
			<Resizable.Pane
				order={3}
				defaultSize={toPercent(SIDEBAR.min, FALLBACK.min)}
				minSize={toPercent(SIDEBAR.min, FALLBACK.min)}
				maxSize={toPercent(SIDEBAR.max, FALLBACK.max)}
				class="flex"
			>
				<EnrichmentsSidebar />
			</Resizable.Pane>
		{/if}
	</Resizable.PaneGroup>
</div>

<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as Resizable from '$lib/components/ui/resizable';
	import { basePath } from '$lib/data/contacts.svelte';
	import EnrichmentsSidebar from './(components)/enrichments-sidebar.svelte';
	import { enrichmentUi } from '../(components)/enrichments-state.svelte';
	import { prototypeSettings } from '../(components)/prototype-settings.svelte';
	import ListsSidebar from './(components)/lists-sidebar.svelte';
	import { LEADS_SURFACE } from './(components)/surface';

	let { children } = $props();

	// The job filter is mirrored in the URL as ?job= so filtered views are
	// shareable and survive a refresh. Adopt a deep link before effects run…
	const initialJob = page.url.searchParams.get('job');
	if (initialJob) enrichmentUi.selectedJobId = initialJob;

	// …restore whichever filter a history entry had on back/forward…
	afterNavigate((navigation) => {
		if (navigation.type === 'popstate') {
			enrichmentUi.selectedJobId = page.url.searchParams.get('job');
		}
	});

	// …and mirror filter changes (timeline clicks, "Clear") back into the URL.
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId === page.url.searchParams.get('job')) return;
		const url = new URL(page.url.href);
		if (jobId) url.searchParams.set('job', jobId);
		else url.searchParams.delete('job');
		goto(url, { replaceState: true, keepFocus: true, noScroll: true });
	});

	// Enrichment jobs are people-only for now, so the panel hides on companies.
	// It also stays hidden until the workspace has run at least one enrichment;
	// it is expanded by default and the header button collapses it.
	const isPeopleSection = $derived(!page.url.pathname.startsWith(basePath('company')));
	const hasEnrichments = $derived(LEADS_SURFACE.jobs.length > 0);
	// "Stats & history in table header" design: no sidebar at all — the job
	// history moves behind a button in the leads header.
	const sidebarDesign = $derived(prototypeSettings.enrichmentDesign !== 'header-full');

	// PaneForge sizes panes in percentages; measuring the container lets us
	// express the sidebars' default/min/max widths in pixels instead.
	let containerWidth = $state(0);
	function toPercent(px: number, fallback: number): number {
		return containerWidth > 0 ? (px / containerWidth) * 100 : fallback;
	}

	const LIST_SIDEBAR = { default: 280, min: 220, max: 400 };
	const ENRICHMENT_SIDEBAR = { default: 280, min: 220, max: 400 };
	// Fallbacks (used before the first measure, e.g. during SSR) assume a
	// ~1440px-wide container.
	const FALLBACK = { default: 21, min: 15, max: 28 };
</script>

<!-- --page-offset = surrounding chrome, set by the v1 layout per nav design
     (68px navbar: 56px top nav + 12px bottom margin; 24px sidebar). -->
<div
	bind:clientWidth={containerWidth}
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	<Resizable.PaneGroup direction="horizontal" class="min-w-0 flex-1">
		<Resizable.Pane
			order={1}
			defaultSize={toPercent(LIST_SIDEBAR.default, FALLBACK.default)}
			minSize={toPercent(LIST_SIDEBAR.min, FALLBACK.min)}
			maxSize={toPercent(LIST_SIDEBAR.max, FALLBACK.max)}
			class="flex"
		>
			<ListsSidebar />
		</Resizable.Pane>
		<Resizable.Handle />
		<Resizable.Pane order={2} class="flex min-w-0 flex-col">
			{@render children()}
		</Resizable.Pane>
		{#if isPeopleSection && hasEnrichments && sidebarDesign && !enrichmentUi.collapsed}
			<Resizable.Handle />
			<Resizable.Pane
				order={3}
				defaultSize={toPercent(ENRICHMENT_SIDEBAR.default, FALLBACK.default)}
				minSize={toPercent(ENRICHMENT_SIDEBAR.min, FALLBACK.min)}
				maxSize={toPercent(ENRICHMENT_SIDEBAR.max, FALLBACK.max)}
				class="flex"
			>
				<EnrichmentsSidebar />
			</Resizable.Pane>
		{/if}
	</Resizable.PaneGroup>
</div>

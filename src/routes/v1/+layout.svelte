<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { adoptCrmJobsAsLeadImports } from '$lib/data/contacts.svelte';
	import AppNavbar from './(components)/app-navbar.svelte';
	import AppSidebar from './(components)/app-sidebar.svelte';
	import CrmAutomationSheet from './(components)/crm-automation-sheet.svelte';
	import EnrichmentCompletionToasts from './(components)/enrichment-completion-toasts.svelte';
	import NewEnrichmentDialog from './(components)/new-enrichment-dialog.svelte';
	import PrototypeCommand from './(components)/prototype-command.svelte';
	import { prototypeSettings } from './(components)/prototype-settings.svelte';

	let { children } = $props();

	// Default design: every CRM run is a lead import, so seeded mirror-style
	// runs show in the Enrichments and Lists tabs like any other enrichment.
	// The CRM tab keeps just the mirrored tables and lists.
	adoptCrmJobsAsLeadImports();
</script>

{#if prototypeSettings.navDesign === 'sidebar'}
	<!-- The provider paints the whole canvas; the sidebar itself is transparent.
	     --page-offset tells pages how much vertical chrome surrounds them
	     (12px top padding + 12px bottom margin here, vs 68px in navbar mode). -->
	<Sidebar.Provider class="bg-fe-grey-50" style="--page-offset: 24px;">
		<AppSidebar />
		<Sidebar.Inset class="min-w-0 bg-transparent px-3 pt-3">
			{@render children()}
		</Sidebar.Inset>
	</Sidebar.Provider>
{:else}
	<main class="flex min-h-screen flex-col bg-fe-grey-50 px-3">
		<AppNavbar />
		{@render children()}
	</main>
{/if}

<!-- Cmd+K palette for tweaking prototype settings, available in every design. -->
<PrototypeCommand />

<!-- New-enrichment wizard dialog, opened by ?kind=… from any page. -->
<NewEnrichmentDialog />

<!-- CRM automation edit sheet — opens from any run of an automation
     (history rows, timeline cards, the leads header's job breadcrumb). -->
<CrmAutomationSheet />

<!-- Toasts finished enrichments, whatever page (and nav design) is active. -->
<EnrichmentCompletionToasts />

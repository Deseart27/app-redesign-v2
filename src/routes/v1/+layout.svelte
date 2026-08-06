<script lang="ts">
	import * as Sidebar from '$lib/components/ui/sidebar';
	import AppNavbar from './(components)/app-navbar.svelte';
	import AppSidebar from './(components)/app-sidebar.svelte';
	import EnrichmentCompletionToasts from './(components)/enrichment-completion-toasts.svelte';
	import PrototypeCommand from './(components)/prototype-command.svelte';
	import { prototypeSettings } from './(components)/prototype-settings.svelte';

	let { children } = $props();
</script>

{#if prototypeSettings.navDesign === 'sidebar'}
	<!-- The provider paints the whole canvas; the sidebar itself is transparent.
	     --page-offset tells pages how much vertical chrome surrounds them
	     (12px top padding + 12px bottom margin here, vs 68px in navbar mode). -->
	<Sidebar.Provider class="bg-grey-50" style="--page-offset: 24px;">
		<AppSidebar />
		<Sidebar.Inset class="min-w-0 bg-transparent px-3 pt-3">
			{@render children()}
		</Sidebar.Inset>
	</Sidebar.Provider>
{:else}
	<main class="flex min-h-screen flex-col bg-grey-50 px-3">
		<AppNavbar />
		{@render children()}
	</main>
{/if}

<!-- Cmd+K palette for tweaking prototype settings, available in every design. -->
<PrototypeCommand />

<!-- Toasts finished enrichments, whatever page (and nav design) is active. -->
<EnrichmentCompletionToasts />

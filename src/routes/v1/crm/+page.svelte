<script lang="ts">
	import { goto } from '$app/navigation';
	import { crmBasePath } from '$lib/data/contacts.svelte';
	import CrmSimplePage from './(components)/crm-simple-page.svelte';
	import { prototypeSettings } from '../(components)/prototype-settings.svelte';

	// Advanced design: the CRM root hops to the contacts table, like the old
	// server redirect. Simple design: the root *is* the CRM page — one
	// enrichments-style home for CRM runs.
	$effect(() => {
		if (prototypeSettings.crmDesign === 'full') {
			goto(crmBasePath('people'), { replaceState: true });
		}
	});
</script>

{#if prototypeSettings.crmDesign === 'simple'}
	<CrmSimplePage />
{/if}

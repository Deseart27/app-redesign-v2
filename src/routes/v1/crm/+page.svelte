<script lang="ts">
	import { goto } from '$app/navigation';
	import { crmBasePath } from '$lib/data/contacts.svelte';
	import { prototypeSettings } from '../(components)/prototype-settings.svelte';
	import CrmSimplePage from './(components)/crm-simple-page.svelte';

	// The CRM root: the simple variant's home page, or — in the full variant —
	// a hop to the contacts table, like the old server redirect. The variant
	// lives in localStorage, so the decision has to happen on the client.
	$effect(() => {
		if (prototypeSettings.crmDesign === 'full') {
			goto(crmBasePath('people'), { replaceState: true });
		}
	});
</script>

{#if prototypeSettings.crmDesign === 'simple'}
	<CrmSimplePage />
{/if}

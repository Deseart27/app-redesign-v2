<script lang="ts">
	import { goto } from '$app/navigation';
	import { crmBasePath } from '$lib/data/contacts.svelte';

	// The CRM root always hops to the advanced contacts table, like the old
	// server redirect. (The simple enrichments-style home is a draft — see
	// (components)/crm-simple-page.svelte.)
	$effect(() => {
		goto(crmBasePath('people'), { replaceState: true });
	});
</script>

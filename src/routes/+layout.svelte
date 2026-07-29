<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { session } from '$lib/data/contacts.svelte';

	let { children } = $props();

	// The database lives in memory, so a hard reload on a deep link loses the
	// session — send the user back to the home page to pick a data mode.
	const needsSession = $derived(session.mode === null && page.url.pathname !== '/');

	$effect(() => {
		if (needsSession) goto('/', { replaceState: true });
	});
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>

<Tooltip.Provider>
	{#if !needsSession}
		{@render children()}
	{/if}
</Tooltip.Provider>

<Toaster />

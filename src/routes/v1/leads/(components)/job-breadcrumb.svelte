<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, enrichmentJobName, type ContactList } from '$lib/data/contacts.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { getSurface } from './surface';

	let {
		list,
		count
	}: {
		/** Scope the view was filtered from — no list means the "All" view. */
		list?: ContactList;
		/** Rows currently visible under the job filter. */
		count: number;
	} = $props();

	// "All people" in Leads, "CRM contacts" in the CRM section.
	const surface = getSurface();

	const job = $derived(
		db.enrichments.find((candidate) => candidate.id === enrichmentUi.selectedJobId)
	);
</script>

<!-- Scope crumb: navigates "up" by dropping the job filter. -->
<Button
	variant="ghost"
	size="sm"
	class="gap-2.5 pr-2 pl-0 text-lg font-medium text-grey-600 hover:text-grey-900"
	onclick={() => (enrichmentUi.selectedJobId = null)}
	aria-label="Back to {list ? list.name : surface.labels.allPeople}"
>
	{#if list}
		<ListIcon icon={list.icon} color={list.color} class="size-6 -translate-x-px rounded-[6px]" />
		<span class="max-w-40 truncate">{list.name}</span>
	{:else}
		{surface.labels.allPeople}
	{/if}
</Button>

<Icon name="chevron_right" class="text-[18px] text-grey-500" />

<!-- Current segment: the job the table is filtered by. -->
<span class="mr-2 flex min-w-0 items-center gap-2 px-1 text-lg font-medium text-grey-900">
	<span class="truncate">{job ? enrichmentJobName(job) : 'Enrichment'}</span>
	<span class="font-normal text-grey-600 tabular-nums">{count}</span>
</span>

<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { filterCompanies, filterPeople, type SearchTab } from '$lib/data/search';
	import SearchFiltersSidebar from './(components)/search-filters-sidebar.svelte';
	import SearchHomeCard from './(components)/search-home-card.svelte';
	import SearchResults from './(components)/search-results.svelte';
	import SearchSkeleton from './(components)/search-skeleton.svelte';

	let tab = $state<SearchTab>('people');
	const activeFilters = new SvelteSet<string>();

	function onTabChange(next: SearchTab) {
		if (next === tab) return;
		tab = next;
		// Filters from the other tab would silently keep filtering, so reset.
		activeFilters.clear();
	}

	const people = $derived(filterPeople(activeFilters));
	const companies = $derived(filterCompanies(activeFilters));
	const count = $derived(tab === 'people' ? people.length : companies.length);
	const countLabel = $derived.by(() => {
		if (tab === 'people') return count === 1 ? 'person' : 'people';
		return count === 1 ? 'company' : 'companies';
	});

	// With no filter, the page is the app's home: skeleton rows behind the
	// floating "Find & Enrich" card.
	const idle = $derived(activeFilters.size === 0);
</script>

<svelte:head>
	<title>Search — FullEnrich</title>
</svelte:head>

<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	class="mb-3 flex h-[calc(100dvh-68px)] overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<SearchFiltersSidebar {tab} {onTabChange} {activeFilters} />

	<section class="relative flex min-w-0 flex-1 flex-col">
		{#if idle}
			<SearchSkeleton />
			<SearchHomeCard />
		{:else}
			<header class="flex h-14 shrink-0 items-center justify-between border-b border-grey-200 px-3">
				<h1 class="px-2 text-lg font-medium text-grey-900">
					{count}
					{countLabel}
				</h1>
				<Button variant="ghost" size="sm" onclick={() => activeFilters.clear()}>
					<Icon name="filter_list_off" class="text-[16px] text-grey-600" />
					Clear filters
				</Button>
			</header>
			{#key tab}
				<SearchResults {tab} {people} {companies} />
			{/key}
		{/if}
	</section>
</div>

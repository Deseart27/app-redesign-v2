<script lang="ts">
	import type { SvelteSet } from 'svelte/reactivity';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { SEARCH_FILTERS, type SearchTab } from '$lib/data/search';
	import { cn } from '$lib/utils';

	let {
		tab,
		onTabChange,
		activeFilters
	}: {
		tab: SearchTab;
		onTabChange: (tab: SearchTab) => void;
		activeFilters: SvelteSet<string>;
	} = $props();

	const TABS: Array<{ value: SearchTab; label: string }> = [
		{ value: 'people', label: 'People' },
		{ value: 'companies', label: 'Companies' }
	];

	let search = $state('');

	// The people tab exposes company filters too (they apply to a person
	// through their company); the companies tab only shows company filters.
	const filters = $derived(
		SEARCH_FILTERS.filter(
			(filter) =>
				(tab === 'people' || filter.group === 'company') &&
				filter.label.toLowerCase().includes(search.trim().toLowerCase())
		)
	);

	function toggle(id: string) {
		if (activeFilters.has(id)) activeFilters.delete(id);
		else activeFilters.add(id);
	}
</script>

<aside class="flex w-[300px] shrink-0 flex-col border-r border-grey-200">
	<!-- Fixed h-14 keeps the bottom border flush with the main header's. -->
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-grey-200 px-3">
		{#each TABS as item (item.value)}
			<button
				type="button"
				onclick={() => onTabChange(item.value)}
				class={cn(
					'flex h-8 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors',
					tab === item.value ? 'bg-grey-100 text-grey-900' : 'text-grey-700 hover:bg-grey-50'
				)}
				aria-pressed={tab === item.value}
			>
				{item.label}
			</button>
		{/each}
	</div>

	<div class="px-3 pt-3">
		<div class="relative">
			<Icon
				name="search"
				class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[16px] text-grey-600 opacity-70"
			/>
			<input
				bind:value={search}
				type="text"
				placeholder="Search filters"
				class="h-8 w-full rounded-md border border-grey-200 bg-white pr-2.5 pl-8 text-sm shadow-2xs outline-none placeholder:text-grey-600 focus:border-ring focus:ring-3 focus:ring-ring/50"
			/>
		</div>
	</div>

	<nav class="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-2">
		{#if filters.length === 0}
			<p class="px-2.5 py-4 text-center text-sm text-grey-600">No filters match your search.</p>
		{/if}
		{#each filters as filter (filter.id)}
			{@const active = activeFilters.has(filter.id)}
			<button
				type="button"
				onclick={() => toggle(filter.id)}
				class={cn(
					'flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-left transition-colors',
					active ? 'bg-brand-50 hover:bg-brand-100' : 'hover:bg-accent'
				)}
			>
				<Icon
					name={filter.icon}
					class={cn('shrink-0 text-[16px]', active ? 'text-brand-600' : 'text-grey-600 opacity-50')}
				/>
				<span class="min-w-0 flex-1 truncate text-sm font-medium text-grey-950">
					{filter.label}
				</span>
				{#if active}
					<span class="max-w-32 truncate text-xs font-medium text-brand-600">{filter.value}</span>
					<Icon name="close" class="shrink-0 text-[16px] text-grey-600 opacity-50" />
				{:else}
					<Icon name="add" class="shrink-0 text-[16px] text-grey-600 opacity-50" />
				{/if}
			</button>
		{/each}
	</nav>
</aside>

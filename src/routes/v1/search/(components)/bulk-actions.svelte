<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { createList, db, type ContactList } from '$lib/data/contacts.svelte';
	import type { SearchTab } from '$lib/data/search';
	import ListIcon from '../../leads/(components)/list-icon.svelte';
	import type { EnrichField } from './enrich-fields';
	import EnrichMenu from './enrich-menu.svelte';
	import NewListForm, { newListDraft } from './new-list-form.svelte';

	let {
		tab,
		selected,
		pageIds,
		allIds,
		onAddToList,
		onEnrich
	}: {
		tab: SearchTab;
		/** Row ids checked in the results table. */
		selected: ReadonlySet<string>;
		/** Ids of the rows on the current page. */
		pageIds: string[];
		/** Ids of every row in the search results. */
		allIds: string[];
		onAddToList: (ids: string[], list: ContactList) => void;
		onEnrich: (ids: string[], fields: EnrichField[], listId?: string) => void;
	} = $props();

	/** With no selection, the first dropdown step picks the scope to act on. */
	type Scope = 'page' | 'search';

	let addOpen = $state(false);
	let enrichOpen = $state(false);
	let addScope = $state<Scope | null>(null);
	let enrichScope = $state<Scope | null>(null);
	let listSearch = $state('');
	// "New list" shows a draft form; the list is only created on confirm.
	let creatingList = $state(false);
	let draft = $state(newListDraft());

	function idsFor(scope: Scope | null): string[] {
		if (selected.size > 0) return [...selected];
		if (scope === 'page') return pageIds;
		if (scope === 'search') return allIds;
		return [];
	}

	function entityLabel(count: number): string {
		if (tab === 'people') return count === 1 ? 'person' : 'people';
		return count === 1 ? 'company' : 'companies';
	}

	const listType = $derived(tab === 'people' ? ('people' as const) : ('company' as const));
	const lists = $derived(db.lists.filter((list) => list.type === listType));
	const filteredLists = $derived(
		lists.filter((list) => list.name.toLowerCase().includes(listSearch.trim().toLowerCase()))
	);

	const disabled = $derived(selected.size === 0 && allIds.length === 0);

	function addTo(list: ContactList) {
		onAddToList(idsFor(addScope), list);
		addOpen = false;
	}
</script>

{#snippet scopeStep(choose: (scope: Scope) => void)}
	<DropdownMenu.Label>Continue with</DropdownMenu.Label>
	<DropdownMenu.Item closeOnSelect={false} onclick={() => choose('page')}>
		All in page
		<span class="ml-auto text-xs text-grey-600 tabular-nums">{pageIds.length}</span>
	</DropdownMenu.Item>
	<DropdownMenu.Item closeOnSelect={false} onclick={() => choose('search')}>
		All in search
		<span class="ml-auto text-xs text-grey-600 tabular-nums">{allIds.length}</span>
	</DropdownMenu.Item>
{/snippet}

<!-- Add to list -->
<DropdownMenu.Root
	bind:open={addOpen}
	onOpenChange={(next) => {
		if (next) {
			addScope = null;
			listSearch = '';
			creatingList = false;
			draft = newListDraft();
		}
	}}
>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" size="sm" {disabled} {...props}>
				<Icon name="playlist_add" class="text-base text-grey-600" />
				Add to list
				{#if selected.size > 0}
					<span class="font-normal text-grey-600 tabular-nums">{selected.size}</span>
				{/if}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-64">
		{#if selected.size === 0 && addScope === null}
			{@render scopeStep((scope) => (addScope = scope))}
		{:else if creatingList}
			{@const count = idsFor(addScope).length}
			<div class="mb-1 flex items-center gap-1">
				<Button
					variant="ghost"
					size="sm"
					aria-label="Back to list picker"
					onclick={() => (creatingList = false)}
				>
					<Icon name="arrow_back" class="text-[16px] text-grey-600" />
					New list
				</Button>
				<!-- <span class="text-sm font-medium text-grey-900">New list</span> -->
			</div>
			<DropdownMenu.Separator />
			<NewListForm bind:draft />
			<div class="flex justify-end p-1">
				<Button size="sm" onclick={() => addTo(createList(listType, draft))}>
					Add {count}
					{entityLabel(count)}
				</Button>
			</div>
		{:else}
			{@const count = idsFor(addScope).length}
			<DropdownMenu.Label>
				Add {count}
				{entityLabel(count)} to…
			</DropdownMenu.Label>
			<div class="relative p-1 pt-0.5">
				<Icon
					name="search"
					class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px] text-grey-600 opacity-70"
				/>
				<input
					bind:value={listSearch}
					type="text"
					placeholder="List name..."
					aria-label="Search lists"
					class="h-7 w-full rounded-md border border-grey-200 bg-white pr-2 pl-7 text-sm outline-none placeholder:text-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
					onkeydown={(event) => event.stopPropagation()}
				/>
			</div>
			<div class="max-h-60 overflow-y-auto">
				{#if filteredLists.length === 0}
					<p class="px-2 py-3 text-center text-sm text-grey-600">No lists found.</p>
				{/if}
				{#each filteredLists as list (list.id)}
					<DropdownMenu.Item onclick={() => addTo(list)}>
						<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
						<span class="truncate">{list.name}</span>
					</DropdownMenu.Item>
				{/each}
			</div>
			<DropdownMenu.Separator />
			<DropdownMenu.Item closeOnSelect={false} onclick={() => (creatingList = true)}>
				<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
				New list
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

<!-- Enrich — people only: enrichment jobs run on people, not companies -->
{#if tab === 'people'}
	<DropdownMenu.Root
		bind:open={enrichOpen}
		onOpenChange={(next) => {
			if (next) enrichScope = null;
		}}
	>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button size="sm" {disabled} {...props}>
					<Icon name="auto_awesome" class="text-base opacity-60" />
					Enrich
					{#if selected.size > 0}
						<span class="font-normal tabular-nums opacity-70">{selected.size}</span>
					{/if}
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-64">
			{#if selected.size === 0 && enrichScope === null}
				{@render scopeStep((scope) => (enrichScope = scope))}
			{:else}
				{@const ids = idsFor(enrichScope)}
				<EnrichMenu
					count={ids.length}
					subjectLabel={`${ids.length} ${entityLabel(ids.length)}`}
					onEnrich={(fields, listId) => {
						onEnrich(ids, fields, listId);
						enrichOpen = false;
					}}
				/>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}

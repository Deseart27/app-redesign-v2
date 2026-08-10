<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { createList, db, type ContactList } from '$lib/data/contacts.svelte';
	import type { SearchTab } from '$lib/data/search';
	import type { EnrichField } from '../../(components)/enrich-fields';
	import EnrichMenu from '../../(components)/enrich-menu.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import ListPicker from '../../(components)/list-picker.svelte';
	import { newListDraft } from '../../(components)/new-list-form.svelte';
	import ScopeStep, { type BulkScope } from '../../(components)/scope-step.svelte';

	let {
		tab,
		selected,
		pageIds,
		allIds,
		onAddToList,
		onEnrich,
		onPushToCrm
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
		onPushToCrm: (ids: string[]) => void;
	} = $props();

	let addOpen = $state(false);
	let enrichOpen = $state(false);
	let crmOpen = $state(false);
	// With no selection, the first dropdown step picks the scope to act on.
	let addScope = $state<BulkScope | null>(null);
	let enrichScope = $state<BulkScope | null>(null);
	// "New list" shows a draft form; the list is only created on confirm.
	let creatingList = $state(false);
	let draft = $state(newListDraft());

	function idsFor(scope: BulkScope | null): string[] {
		if (selected.size > 0) return [...selected];
		if (scope === 'page') return pageIds;
		if (scope === 'view') return allIds;
		return [];
	}

	function entityLabel(count: number): string {
		if (tab === 'people') return count === 1 ? 'person' : 'people';
		return count === 1 ? 'company' : 'companies';
	}

	const listType = $derived(tab === 'people' ? ('people' as const) : ('company' as const));
	const lists = $derived(db.lists.filter((list) => list.type === listType));

	const disabled = $derived(selected.size === 0 && allIds.length === 0);

	function addTo(list: ContactList) {
		onAddToList(idsFor(addScope), list);
		addOpen = false;
	}
</script>

<!-- Add to list -->
<DropdownMenu.Root
	bind:open={addOpen}
	onOpenChange={(next) => {
		if (next) {
			addScope = null;
			creatingList = false;
			draft = newListDraft();
		}
	}}
>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" size="sm" {disabled} {...props}>
				<Icon name="playlist_add" class="text-base text-fe-grey-600" />
				Add to list
				{#if selected.size > 0}
					<span class="font-normal text-fe-grey-600 tabular-nums">{selected.size}</span>
				{/if}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-64">
		{#if selected.size === 0 && addScope === null}
			<ScopeStep
				pageCount={pageIds.length}
				viewCount={allIds.length}
				viewLabel="All in search"
				onChoose={(scope) => (addScope = scope)}
			/>
		{:else}
			{@const count = idsFor(addScope).length}
			{#if !creatingList}
				<DropdownMenu.Label>
					Add {count}
					{entityLabel(count)} to…
				</DropdownMenu.Label>
			{/if}
			<ListPicker {lists} bind:draft bind:creating={creatingList}>
				{#snippet item(list)}
					<DropdownMenu.Item onclick={() => addTo(list)}>
						<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
						<span class="truncate">{list.name}</span>
					</DropdownMenu.Item>
				{/snippet}
				{#snippet formFooter()}
					<div class="flex justify-end p-1">
						<Button size="sm" onclick={() => addTo(createList(listType, draft))}>
							Add {count}
							{entityLabel(count)}
						</Button>
					</div>
				{/snippet}
			</ListPicker>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>

<!-- Export / Push to HubSpot — same button group as the leads header. Pushes
     the checked rows directly; with no selection a scope step picks between
     the current page and the whole search. -->
<ButtonGroup.Root>
	<Button size="sm" variant="outline">
		Download
		<Icon name="download" class="text-[16px] opacity-60" />
	</Button>
	{#if selected.size > 0}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						size="icon-sm"
						variant="outline"
						aria-label="Push to HubSpot"
						onclick={() => onPushToCrm([...selected])}
					>
						<Icon name="custom-hubspot" />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content side="bottom">
				Push {selected.size} selected to HubSpot
			</Tooltip.Content>
		</Tooltip.Root>
	{:else}
		<DropdownMenu.Root bind:open={crmOpen}>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props: tooltipProps })}
						<DropdownMenu.Trigger {...tooltipProps}>
							{#snippet child({ props })}
								<Button
									{...props}
									size="icon-sm"
									variant="outline"
									{disabled}
									aria-label="Push to HubSpot"
								>
									<Icon name="custom-hubspot" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content side="bottom">Push to HubSpot</Tooltip.Content>
			</Tooltip.Root>
			<DropdownMenu.Content align="end" class="w-64">
				<ScopeStep
					pageCount={pageIds.length}
					viewCount={allIds.length}
					viewLabel="All in search"
					onChoose={(scope) => {
						onPushToCrm(scope === 'page' ? pageIds : allIds);
						crmOpen = false;
					}}
				/>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
</ButtonGroup.Root>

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
				<ScopeStep
					pageCount={pageIds.length}
					viewCount={allIds.length}
					viewLabel="All in search"
					onChoose={(scope) => (enrichScope = scope)}
				/>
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

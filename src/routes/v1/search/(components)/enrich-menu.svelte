<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { createList, db } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import ListIcon from '../../leads/(components)/list-icon.svelte';
	import { ENRICH_FIELDS, type EnrichField } from './enrich-fields';
	import NewListForm, { newListDraft } from './new-list-form.svelte';

	let {
		count = 1,
		subjectLabel,
		initialField,
		preselectedListId = null,
		onEnrich
	}: {
		/** People the enrichment will run on — multiplies the credits estimate. */
		count?: number;
		/** Used in the Enrich button's accessible label, e.g. a name or "12 people". */
		subjectLabel: string;
		/** Field checked when the menu opens (the clicked cell's column). */
		initialField?: EnrichField;
		/** List checked by default in the "Add to list" submenu. */
		preselectedListId?: string | null;
		/** Called on Enrich with the chosen fields and resolved list, if any. */
		onEnrich: (fields: EnrichField[], listId?: string) => void;
	} = $props();

	// This component is mounted fresh on every dropdown open (closed menu
	// content is unmounted), so capturing the props' initial values is enough.
	// svelte-ignore state_referenced_locally
	const checkedFields = new SvelteSet<EnrichField>(initialField ? [initialField] : []);
	// svelte-ignore state_referenced_locally
	let selectedListId = $state<string | null>(preselectedListId);
	let listSearch = $state('');

	function toggleField(key: EnrichField) {
		if (checkedFields.has(key)) checkedFields.delete(key);
		else checkedFields.add(key);
	}

	// Sentinel: the list is only created when the enrichment actually starts.
	const NEW_LIST_ID = 'new-list';
	let draft = $state(newListDraft());
	// "New list" navigates the submenu to a focused draft form, mirroring the
	// bulk "Add to list" dropdown.
	let creatingList = $state(false);

	function startEnrichment() {
		// The list picked in the submenu — deferred "New list" gets created now,
		// with whatever name/icon/color the user drafted.
		const listId =
			selectedListId === NEW_LIST_ID
				? createList('people', draft).id
				: (selectedListId ?? undefined);
		onEnrich([...checkedFields], listId);
	}

	const peopleLists = $derived(db.lists.filter((list) => list.type === 'people'));
	const filteredLists = $derived(
		peopleLists.filter((list) => list.name.toLowerCase().includes(listSearch.trim().toLowerCase()))
	);
	const selectedList = $derived(peopleLists.find((list) => list.id === selectedListId));
	const totalCredits = $derived(
		ENRICH_FIELDS.filter((candidate) => checkedFields.has(candidate.key)).reduce(
			(sum, candidate) => sum + candidate.credits,
			0
		) * count
	);
</script>

<DropdownMenu.Label>Enrichment data</DropdownMenu.Label>
{#each ENRICH_FIELDS as item (item.key)}
	{@const checked = checkedFields.has(item.key)}
	<DropdownMenu.Item closeOnSelect={false} onclick={() => toggleField(item.key)}>
		<span
			class={cn(
				'flex size-5 shrink-0 items-center justify-center rounded-[4px] transition-all',
				item.chip,
				!checked && 'opacity-40 grayscale'
			)}
		>
			<Icon name={item.icon} class="text-[14px]" />
		</span>
		{item.label}
		<span class="ml-auto text-xs text-grey-600 tabular-nums">
			{item.credits}
			{item.credits === 1 ? 'credit' : 'credits'}
		</span>
		<Checkbox {checked} class="pointer-events-none size-3.5" tabindex={-1} aria-hidden="true" />
	</DropdownMenu.Item>
{/each}

<DropdownMenu.Separator />
<DropdownMenu.Sub>
	<DropdownMenu.Label
		>Add to list <span class="text-xs text-grey-600"> • optional</span></DropdownMenu.Label
	>
	<DropdownMenu.SubTrigger>
		{#if selectedList}
			<ListIcon icon={selectedList.icon} color={selectedList.color} class="size-5 rounded-[4px]" />
			<span class="truncate">{selectedList.name}</span>
		{:else if selectedListId === NEW_LIST_ID}
			<ListIcon icon={draft.icon} color={draft.color} class="size-5 rounded-[4px]" />
			<span class="truncate">{draft.name.trim() || 'New list'}</span>
		{:else}
			<ListIcon
				icon="folder"
				class="size-5 rounded-[4px] border border-dashed border-grey-400 text-grey-500"
			/>

			Select list
		{/if}
	</DropdownMenu.SubTrigger>
	<DropdownMenu.SubContent class="w-60">
		{#if creatingList}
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
			</div>
			<DropdownMenu.Separator />
			<NewListForm bind:draft />
		{:else}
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
					<DropdownMenu.CheckboxItem
						checked={selectedListId === list.id}
						closeOnSelect={false}
						onCheckedChange={(checked) => {
							selectedListId = checked ? list.id : null;
						}}
					>
						<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
						<span class="truncate">{list.name}</span>
					</DropdownMenu.CheckboxItem>
				{/each}
			</div>

			<DropdownMenu.Separator />

			<DropdownMenu.CheckboxItem
				checked={selectedListId === NEW_LIST_ID}
				closeOnSelect={false}
				onCheckedChange={(checked) => {
					selectedListId = checked ? NEW_LIST_ID : null;
					// Checking navigates to the draft form; unchecking just clears.
					if (checked) creatingList = true;
				}}
			>
				{#if selectedListId === NEW_LIST_ID}
					<ListIcon icon={draft.icon} color={draft.color} class="size-5 rounded-[4px]" />
					<span class="truncate">{draft.name.trim() || 'New list'}</span>
				{:else}
					<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
					New list
				{/if}
			</DropdownMenu.CheckboxItem>
		{/if}
	</DropdownMenu.SubContent>
</DropdownMenu.Sub>

<DropdownMenu.Separator />
<div class="flex items-center justify-between gap-2 py-1 pr-1 pl-2">
	<Button variant="ghost" size="sm" class="px-1">
		<Icon name="custom-credits" class="text-[14px] text-warning-800" />
		<span class="tabular-nums">{totalCredits}</span>
		{totalCredits === 1 ? 'credit' : 'credits'}
	</Button>

	<Button
		size="sm"
		disabled={checkedFields.size === 0}
		onclick={startEnrichment}
		aria-label={`Start enrichment for ${subjectLabel}`}
	>
		Enrich
	</Button>
</div>

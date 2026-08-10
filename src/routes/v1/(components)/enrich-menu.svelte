<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { cn } from '$lib/utils';
	import { getSurface } from '../leads/(components)/surface';
	import { ENRICH_FIELDS, type EnrichField } from './enrich-fields';
	import ListIcon from './list-icon.svelte';
	import ListPicker from './list-picker.svelte';
	import { newListDraft } from './new-list-form.svelte';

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

	const surface = getSurface();

	// This component is mounted fresh on every dropdown open (closed menu
	// content is unmounted), so capturing the props' initial values is enough.
	// svelte-ignore state_referenced_locally
	const checkedFields = new SvelteSet<EnrichField>(initialField ? [initialField] : []);
	// svelte-ignore state_referenced_locally
	let selectedListId = $state<string | null>(preselectedListId);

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
	let listSubOpen = $state(false);

	/** Confirms the draft as the chosen list and dismisses the submenu. */
	function confirmDraft() {
		selectedListId = NEW_LIST_ID;
		creatingList = false;
		listSubOpen = false;
	}

	function startEnrichment() {
		// The list picked in the submenu — deferred "New list" gets created now,
		// with whatever name/icon/color the user drafted.
		const listId =
			selectedListId === NEW_LIST_ID
				? surface.createList('people', draft).id
				: (selectedListId ?? undefined);
		onEnrich([...checkedFields], listId);
	}

	const peopleLists = $derived(surface.lists.filter((list) => list.type === 'people'));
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
		<!-- data-color-lock keeps the item's focus style from recoloring the chip. -->
		<span
			data-color-lock
			class={cn(
				'flex size-5 shrink-0 items-center justify-center rounded-[4px] transition-all',
				item.chip,
				!checked && 'opacity-40 grayscale'
			)}
		>
			<Icon name={item.icon} class="text-[14px]" />
		</span>
		{item.label}
		<span class="ml-auto text-xs text-fe-grey-600 tabular-nums">
			{item.credits}
			{item.credits === 1 ? 'credit' : 'credits'}
		</span>
		<Checkbox {checked} class="pointer-events-none size-3.5" tabindex={-1} aria-hidden="true" />
	</DropdownMenu.Item>
{/each}

<DropdownMenu.Separator />
<DropdownMenu.Sub bind:open={listSubOpen}>
	<DropdownMenu.Label
		>{surface.labels.addToList}
		<span class="text-xs text-fe-grey-600"> • optional</span></DropdownMenu.Label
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
				class="size-5 rounded-[4px] border border-dashed border-fe-grey-400 text-fe-grey-500"
			/>

			Select list
		{/if}
	</DropdownMenu.SubTrigger>
	<DropdownMenu.SubContent class="w-60">
		<ListPicker lists={peopleLists} bind:draft bind:creating={creatingList}>
			{#snippet item(list)}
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
			{/snippet}
			{#snippet newListRow(openForm)}
				<DropdownMenu.CheckboxItem
					checked={selectedListId === NEW_LIST_ID}
					closeOnSelect={false}
					onCheckedChange={(checked) => {
						selectedListId = checked ? NEW_LIST_ID : null;
						// Checking navigates to the draft form; unchecking just clears.
						if (checked) openForm();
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
			{/snippet}
			{#snippet formFooter()}
				<div class="flex justify-end p-1">
					<Button size="sm" onclick={confirmDraft}>Create list</Button>
				</div>
			{/snippet}
		</ListPicker>
	</DropdownMenu.SubContent>
</DropdownMenu.Sub>

<DropdownMenu.Separator />
<div class="flex items-center justify-between gap-2 py-1 pr-1 pl-2">
	<Button variant="ghost" size="sm" class="px-1">
		<Icon name="custom-credits" class="text-[14px] text-fe-credits-800" />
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

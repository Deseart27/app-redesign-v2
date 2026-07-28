<script lang="ts" module>
	export type EnrichField = 'mobileNumber' | 'workEmail' | 'personalEmail';

	/** 1 credit per email, 10 per phone number — same pricing as leads jobs. */
	export const ENRICH_FIELDS: Array<{
		key: EnrichField;
		label: string;
		cta: string;
		icon: string;
		/** Same chip backgrounds as the table column headers. */
		chip: string;
		credits: number;
	}> = [
		{
			key: 'mobileNumber',
			label: 'Mobile number',
			cta: 'Find mobile',
			icon: 'custom-phone',
			chip: 'bg-brand-100',
			credits: 10
		},
		{
			key: 'workEmail',
			label: 'Work email',
			cta: 'Find work email',
			icon: 'custom-work_email',
			chip: 'bg-pink-100',
			credits: 1
		},
		{
			key: 'personalEmail',
			label: 'Personal email',
			cta: 'Find personal email',
			icon: 'custom-personal_email',
			chip: 'bg-blue-100',
			credits: 3
		}
	];
</script>

<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { createList, db } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import ListIcon from '../../leads/(components)/list-icon.svelte';

	let {
		field,
		personName,
		preselectedListId = null,
		onEnrich
	}: {
		field: EnrichField;
		personName: string;
		/** List checked by default in the "Add to list" submenu. */
		preselectedListId?: string | null;
		/** Called on Enrich with the chosen fields and resolved list, if any. */
		onEnrich: (fields: EnrichField[], listId?: string) => void;
	} = $props();

	const fieldMeta = $derived(ENRICH_FIELDS.find((candidate) => candidate.key === field)!);

	let open = $state(false);
	// Seeded on open (see onOpenChange), so no need to initialize from props.
	const checkedFields = new SvelteSet<EnrichField>();
	let selectedListId = $state<string | null>(null);
	let listSearch = $state('');

	// Reopening should always reflect the clicked cell, not a previous draft.
	function onOpenChange(next: boolean) {
		if (next) {
			checkedFields.clear();
			checkedFields.add(field);
			selectedListId = preselectedListId;
			listSearch = '';
		}
	}

	function toggleField(key: EnrichField) {
		if (checkedFields.has(key)) checkedFields.delete(key);
		else checkedFields.add(key);
	}

	// Sentinel: the list is only created when the enrichment actually starts.
	const NEW_LIST_ID = 'new-list';

	function startEnrichment() {
		// The list picked in the submenu — deferred "New list" gets created now.
		const listId =
			selectedListId === NEW_LIST_ID ? createList('people').id : (selectedListId ?? undefined);
		onEnrich([...checkedFields], listId);
		open = false;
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
		)
	);
</script>

<DropdownMenu.Root bind:open {onOpenChange}>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" size="xs" class="pl-1" {...props}>
				<Icon name="auto_awesome" class="text-base opacity-40" />
				{fieldMeta.cta}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-64">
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
					<ListIcon
						icon={selectedList.icon}
						color={selectedList.color}
						class="size-5 rounded-[4px]"
					/>
					<span class="truncate">{selectedList.name}</span>
				{:else if selectedListId === NEW_LIST_ID}
					<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
					New list
				{:else}
					<ListIcon
						icon="folder"
						class="size-5 rounded-[4px] border border-dashed border-grey-400 text-grey-500"
					/>

					Select list
				{/if}
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-60">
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
					}}
				>
					<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
					New list
				</DropdownMenu.CheckboxItem>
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
				aria-label={`Start enrichment for ${personName}`}
			>
				Enrich
			</Button>
		</div>
	</DropdownMenu.Content>
</DropdownMenu.Root>

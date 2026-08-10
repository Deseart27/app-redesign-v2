<script lang="ts" module>
	/** Sentinel — the list is only created when the enrichment starts. */
	export const NEW_LIST_ID = 'new-list';
</script>

<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db } from '$lib/data/contacts.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import ListPicker from '../../(components)/list-picker.svelte';
	import type { NewListDraft } from '../../(components)/new-list-form.svelte';

	/** Optional single-list choice with a deferred "New list" draft. */
	let {
		selectedListId = $bindable(null),
		draft = $bindable()
	}: {
		selectedListId?: string | null;
		draft: NewListDraft;
	} = $props();

	let creating = $state(false);
	let open = $state(false);

	const peopleLists = $derived(db.lists.filter((list) => list.type === 'people'));
	const selectedList = $derived(peopleLists.find((list) => list.id === selectedListId));

	/** Confirms the draft as the chosen list and dismisses the dropdown. */
	function confirmDraft() {
		selectedListId = NEW_LIST_ID;
		creating = false;
		open = false;
	}
</script>

<DropdownMenu.Root bind:open>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" size="sm" class="w-64 justify-between" {...props}>
				<span class="flex min-w-0 items-center gap-2">
					{#if selectedList}
						<ListIcon
							icon={selectedList.icon}
							color={selectedList.color}
							class="size-5 rounded-[4px]"
						/>
						<span class="truncate">{selectedList.name}</span>
					{:else if selectedListId === NEW_LIST_ID}
						<ListIcon icon={draft.icon} color={draft.color} class="size-5 rounded-[4px]" />
						<span class="truncate">{draft.name.trim() || 'New list'}</span>
					{:else}
						<ListIcon
							icon="folder"
							class="size-5 rounded-[4px] border border-dashed border-fe-grey-400 text-fe-grey-500"
						/>
						<span class="font-normal text-fe-grey-600">Select list</span>
					{/if}
				</span>
				<Icon name="expand_more" class="text-[16px] opacity-60" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-64">
		<ListPicker lists={peopleLists} bind:draft bind:creating>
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
	</DropdownMenu.Content>
</DropdownMenu.Root>

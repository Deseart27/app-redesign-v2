<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import {
		addToList,
		removeFromList,
		type Company,
		type Contact,
		type ContactList,
		type ListType
	} from '$lib/data/contacts.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import ListPicker from '../../(components)/list-picker.svelte';
	import { newListDraft } from '../../(components)/new-list-form.svelte';
	import { getSurface } from './surface';

	/**
	 * Gmail-labels-style list membership editor for a set of records: each
	 * list's checkbox is checked / indeterminate / unchecked depending on how
	 * many of the records it contains, and toggling applies immediately.
	 */
	let {
		type,
		members,
		onCreated
	}: {
		type: ListType;
		/** Records whose membership is being edited. */
		members: Array<Contact | Company>;
		/** Called after "New list" is confirmed (e.g. to close the dropdown). */
		onCreated?: () => void;
	} = $props();

	const surface = getSurface();

	// "New list" shows a draft form; the list is only created on confirm.
	let creating = $state(false);
	let draft = $state(newListDraft());

	const lists = $derived(surface.lists.filter((list) => list.type === type));

	function entityLabel(count: number): string {
		if (type === 'company') return count === 1 ? 'company' : 'companies';
		return count === 1 ? 'person' : 'people';
	}

	function membership(list: ContactList): 'all' | 'some' | 'none' {
		const count = members.filter((member) => member.listIds.includes(list.id)).length;
		if (count === 0) return 'none';
		return count === members.length ? 'all' : 'some';
	}

	/** Checked removes everyone, anything else adds everyone. */
	function toggleList(list: ContactList) {
		const label = `${members.length} ${entityLabel(members.length)}`;
		if (membership(list) === 'all') {
			for (const member of members) removeFromList(member, list.id);
			toast.success(`Removed ${label} from “${list.name}”`);
		} else {
			for (const member of members) addToList(member, list.id);
			toast.success(`Added ${label} to “${list.name}”`, {
				action: { label: 'View list', onClick: () => goto(surface.listPath(list)) }
			});
		}
	}

	function createListAndAdd() {
		const list = surface.createList(type, draft);
		for (const member of members) addToList(member, list.id);
		onCreated?.();
		toast.success(`Added ${members.length} ${entityLabel(members.length)} to “${list.name}”`, {
			action: { label: 'View list', onClick: () => goto(surface.listPath(list)) }
		});
	}
</script>

<!-- {#if !creating}
	<DropdownMenu.Label>
		Lists for {members.length}
		{entityLabel(members.length)}
	</DropdownMenu.Label>
{/if} -->
<ListPicker {lists} bind:draft bind:creating>
	{#snippet item(list)}
		{@const state = membership(list)}
		<DropdownMenu.CheckboxItem
			checked={state === 'all'}
			indeterminate={state === 'some'}
			closeOnSelect={false}
			onCheckedChange={() => toggleList(list)}
		>
			<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
			<span class="truncate">{list.name}</span>
		</DropdownMenu.CheckboxItem>
	{/snippet}
	{#snippet formFooter()}
		<div class="flex justify-end p-1">
			<Button size="sm" onclick={createListAndAdd}>
				Add {members.length}
				{entityLabel(members.length)}
			</Button>
		</div>
	{/snippet}
</ListPicker>

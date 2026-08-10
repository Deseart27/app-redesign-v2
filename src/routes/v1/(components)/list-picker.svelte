<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import type { ContactList } from '$lib/data/contacts.svelte';
	import ListIcon from './list-icon.svelte';
	import NewListForm, { type NewListDraft } from './new-list-form.svelte';

	/**
	 * Searchable list chooser for dropdown menus, with a built-in "New list"
	 * flow that navigates to a focused draft form (back header + name/icon/
	 * color). Row rendering is delegated so callers decide the semantics:
	 * plain items, single-select checkboxes, membership checkboxes…
	 */
	let {
		lists,
		draft = $bindable(),
		creating = $bindable(false),
		item,
		newListRow,
		formFooter
	}: {
		/** Lists on offer, already scoped to the right type. */
		lists: ContactList[];
		/** New-list draft, owned by the caller — only created on its confirm. */
		draft: NewListDraft;
		/** True while the focused new-list form is shown. */
		creating?: boolean;
		/** Renders one list row. */
		item: Snippet<[ContactList]>;
		/** Custom "New list" trigger row — receives a callback opening the form. */
		newListRow?: Snippet<[() => void]>;
		/** Rendered under the new-list form (e.g. a confirm button). */
		formFooter?: Snippet;
	} = $props();

	let search = $state('');
	const filtered = $derived(
		lists.filter((list) => list.name.toLowerCase().includes(search.trim().toLowerCase()))
	);

	/** Opens the draft form, carrying the search text over as the name. */
	function openForm() {
		if (!draft.name.trim() && search.trim()) draft.name = search.trim();
		creating = true;
	}
</script>

{#if creating}
	<div class="mb-1 flex items-center gap-1">
		<Button
			variant="ghost"
			size="sm"
			aria-label="Back to list picker"
			onclick={() => (creating = false)}
		>
			<Icon name="arrow_back" class="text-[16px] text-fe-grey-600" />
			New list
		</Button>
	</div>
	<DropdownMenu.Separator />
	<NewListForm bind:draft />
	{@render formFooter?.()}
{:else}
	<div class="relative p-1 pt-0.5">
		<Icon
			name="search"
			class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px] text-fe-grey-600 opacity-70"
		/>
		<input
			bind:value={search}
			type="text"
			placeholder="List name..."
			aria-label="Search lists"
			class="h-7 w-full rounded-md border border-border bg-white pr-2 pl-7 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
			onkeydown={(event) => event.stopPropagation()}
		/>
	</div>
	<div class="max-h-60 overflow-y-auto">
		{#if filtered.length === 0}
			<p class="px-2 py-3 text-center text-sm text-fe-grey-600">No lists found.</p>
		{/if}
		{#each filtered as list (list.id)}
			{@render item(list)}
		{/each}
	</div>
	<DropdownMenu.Separator />
	{#if newListRow}
		{@render newListRow(openForm)}
	{:else}
		<DropdownMenu.Item closeOnSelect={false} onclick={openForm}>
			<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
			New list
		</DropdownMenu.Item>
	{/if}
{/if}

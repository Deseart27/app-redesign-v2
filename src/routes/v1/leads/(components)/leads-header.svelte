<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		addToList,
		createList,
		db,
		listPath,
		removeFromList,
		startContactsEnrichment,
		type Company,
		type Contact,
		type ContactList,
		type ListType
	} from '$lib/data/contacts.svelte';
	import type { EnrichField } from '../../search/(components)/enrich-fields';
	import EnrichMenu from '../../search/(components)/enrich-menu.svelte';
	import NewListForm, { newListDraft } from '../../search/(components)/new-list-form.svelte';
	import { enrichmentUi } from './enrichments-state.svelte';
	import ListIcon from './list-icon.svelte';

	let {
		type = 'people',
		selected = new SvelteSet<string>(),
		pageIds = [],
		allIds = [],
		left,
		filter
	}: {
		type?: ListType;
		/** Checked row ids, owned by the page so the table and header agree. */
		selected?: SvelteSet<string>;
		/** Ids of the rows on the current table page. */
		pageIds?: string[];
		/** Ids of every row in the current view (after filters). */
		allIds?: string[];
		left: Snippet;
		/** Rendered after the title (e.g. the column filters button). */
		filter?: Snippet;
	} = $props();

	const entityPlural = $derived(type === 'company' ? 'companies' : 'people');

	function entityLabel(count: number): string {
		if (type === 'company') return count === 1 ? 'company' : 'companies';
		return count === 1 ? 'person' : 'people';
	}

	// --- Bulk actions -----------------------------------------------------
	/** With no selection, a first dropdown step picks the scope to act on. */
	type Scope = 'page' | 'view';

	let actionsOpen = $state(false);
	let enrichOpen = $state(false);
	let listScope = $state<Scope | null>(null);
	let enrichScope = $state<Scope | null>(null);
	let listSearch = $state('');
	// "New list" shows a draft form; the list is only created on confirm.
	let creatingList = $state(false);
	let draft = $state(newListDraft());

	function idsFor(scope: Scope | null): string[] {
		if (selected.size > 0) return [...selected];
		if (scope === 'page') return pageIds;
		if (scope === 'view') return allIds;
		return [];
	}

	function membersFor(ids: string[]): Array<Contact | Company> {
		const pool: Array<Contact | Company> = type === 'company' ? db.companies : db.contacts;
		const byId = new Map(pool.map((member) => [member.id, member]));
		return ids.map((id) => byId.get(id)).filter((member) => member !== undefined);
	}

	const lists = $derived(db.lists.filter((list) => list.type === type));
	const filteredLists = $derived(
		lists.filter((list) => list.name.toLowerCase().includes(listSearch.trim().toLowerCase()))
	);

	const bulkDisabled = $derived(selected.size === 0 && allIds.length === 0);

	/**
	 * Selection vs list membership: 'all' members in, 'none', or a mix —
	 * rendered as checked / unchecked / indeterminate.
	 */
	function membership(
		list: ContactList,
		members: Array<Contact | Company>
	): 'all' | 'some' | 'none' {
		const count = members.filter((member) => member.listIds.includes(list.id)).length;
		if (count === 0) return 'none';
		return count === members.length ? 'all' : 'some';
	}

	/** Checked removes everyone, anything else adds everyone (Gmail-labels style). */
	function toggleList(list: ContactList, members: Array<Contact | Company>) {
		const label = `${members.length} ${entityLabel(members.length)}`;
		if (membership(list, members) === 'all') {
			for (const member of members) removeFromList(member, list.id);
			toast.success(`Removed ${label} from “${list.name}”`);
		} else {
			for (const member of members) addToList(member, list.id);
			toast.success(`Added ${label} to “${list.name}”`, {
				action: { label: 'View list', onClick: () => goto(listPath(list)) }
			});
		}
	}

	function createListAndAdd(members: Array<Contact | Company>) {
		const list = createList(type, draft);
		for (const member of members) addToList(member, list.id);
		actionsOpen = false;
		toast.success(`Added ${members.length} ${entityLabel(members.length)} to “${list.name}”`, {
			action: { label: 'View list', onClick: () => goto(listPath(list)) }
		});
	}

	function bulkEnrich(fields: EnrichField[], listId?: string) {
		const contacts = membersFor(idsFor(enrichScope)) as Contact[];
		const job = startContactsEnrichment(contacts, fields, 'Leads', listId);
		enrichOpen = false;
		selected.clear();
		toast.success(`Enrichment started on ${contacts.length} ${entityLabel(contacts.length)}`, {
			action: { label: 'View job', onClick: () => (enrichmentUi.selectedJobId = job.id) }
		});
	}
</script>

{#snippet scopeStep(choose: (scope: Scope) => void)}
	<DropdownMenu.Label>Continue with</DropdownMenu.Label>
	<DropdownMenu.Item closeOnSelect={false} onclick={() => choose('page')}>
		All in page
		<span class="ml-auto text-xs text-grey-600 tabular-nums">{pageIds.length}</span>
	</DropdownMenu.Item>
	<DropdownMenu.Item closeOnSelect={false} onclick={() => choose('view')}>
		All in view
		<span class="ml-auto text-xs text-grey-600 tabular-nums">{allIds.length}</span>
	</DropdownMenu.Item>
{/snippet}

<header class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-grey-200 px-3">
	<div class="flex min-w-0 items-center gap-0.5">
		{@render left()}
		{@render filter?.()}
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<DropdownMenu.Root
			bind:open={actionsOpen}
			onOpenChange={(next) => {
				if (next) {
					listScope = null;
					listSearch = '';
					creatingList = false;
					draft = newListDraft();
				}
			}}
		>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button size="sm" variant="ghost" {...props}>
						Actions
						<Icon name="expand_more" class="text-[16px] opacity-60" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-48">
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger disabled={bulkDisabled}>
						<Icon name="drive_file_move" class="text-grey-600" />
						Move to ...
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="w-64">
						{#if selected.size === 0 && listScope === null}
							{@render scopeStep((scope) => (listScope = scope))}
						{:else}
							{@const members = membersFor(idsFor(listScope))}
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
								<div class="flex justify-end p-1">
									<Button size="sm" onclick={() => createListAndAdd(members)}>
										Add {members.length}
										{entityLabel(members.length)}
									</Button>
								</div>
							{:else}
								<DropdownMenu.Label>
									Lists for {members.length}
									{entityLabel(members.length)}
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
										{@const state = membership(list, members)}
										<DropdownMenu.CheckboxItem
											checked={state === 'all'}
											indeterminate={state === 'some'}
											closeOnSelect={false}
											onCheckedChange={() => toggleList(list, members)}
										>
											<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
											<span class="truncate">{list.name}</span>
										</DropdownMenu.CheckboxItem>
									{/each}
								</div>
								<DropdownMenu.Separator />
								<DropdownMenu.Item closeOnSelect={false} onclick={() => (creatingList = true)}>
									<ListIcon icon="add" color="grey" class="size-5 rounded-[4px]" />
									New list
								</DropdownMenu.Item>
							{/if}
						{/if}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>

				<DropdownMenu.Separator />

				<DropdownMenu.Item>
					<Icon name="add" class="text-grey-600" />
					Import leads
				</DropdownMenu.Item>
				<DropdownMenu.Item>
					<Icon name="search" class="text-grey-600" />
					Find similar {entityPlural}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<ButtonGroup.Root>
			<Button size="sm" variant="outline">Export as...</Button>
			<Button size="icon-sm" variant="outline">
				<Icon name="custom-hubspot" />
			</Button>
		</ButtonGroup.Root>

		<!-- Enrichment runs on people only, so companies get no Enrich button. -->
		{#if type === 'people'}
			<DropdownMenu.Root
				bind:open={enrichOpen}
				onOpenChange={(next) => {
					if (next) enrichScope = null;
				}}
			>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button size="sm" disabled={bulkDisabled} {...props}>
							<Icon name="auto_awesome" class="opacity-75" />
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
							preselectedListId={page.params.listId ?? null}
							onEnrich={bulkEnrich}
						/>
					{/if}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}

		{#if type === 'people' && db.enrichments.length > 0 && enrichmentUi.collapsed}
			<Button
				variant="ghost"
				size="icon-sm"
				class="relative"
				aria-label="Show enrichments"
				onclick={() => (enrichmentUi.collapsed = false)}
			>
				<Icon name="menu_open" class="text-[18px] text-grey-600" />
				{#if enrichmentUi.selectedJobId}
					<span class="absolute top-0 right-0 size-2 rounded-full bg-brand-600"></span>
				{/if}
			</Button>
		{/if}
	</div>
</header>

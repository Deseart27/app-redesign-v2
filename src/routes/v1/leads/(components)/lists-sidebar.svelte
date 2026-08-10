<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as ContextMenu from '$lib/components/ui/context-menu';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		addToList,
		CURRENT_USER,
		formatCount,
		LIST_COLORS,
		LIST_ICONS,
		removeFromList,
		touchList,
		type ContactList,
		type ListColor,
		type ListType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import type { EnrichField } from '../../(components)/enrich-fields';
	import EnrichMenu from '../../(components)/enrich-menu.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import NewListForm, { newListDraft } from '../../(components)/new-list-form.svelte';
	import { getSurface } from './surface';

	const surface = getSurface();

	let search = $state('');

	// The Lists section (search + list rows) folds under its header, keeping
	// only the active list's row visible. The "All" row leads the section,
	// above the header, so it stays reachable when collapsed.
	let listsCollapsed = $state(false);

	const TABS = $derived<Array<{ type: ListType; label: string; href: string }>>([
		{ type: 'people', label: surface.labels.people, href: surface.basePath('people') },
		{ type: 'company', label: surface.labels.companies, href: surface.basePath('company') }
	]);

	// The active tab is the URL section — the single source of truth.
	const listType = $derived<ListType>(
		page.url.pathname.startsWith(surface.basePath('company')) ? 'company' : 'people'
	);

	// No list in the URL means the section root ("All") view is active.
	const allActive = $derived(!page.params.listId);

	// The list whose page is open — its row stays visible even while the
	// Lists section is collapsed.
	const activeList = $derived(surface.lists.find((list) => list.id === page.params.listId));

	// Arriving through an enrichment (a toast's view action, a job row, or
	// the wizard's post-start redirect) folds the Lists section — down to
	// the job's list, or entirely when the job opens on the All people view.
	$effect(() => {
		if (!enrichmentUi.collapseLists) return;
		enrichmentUi.collapseLists = false;
		listsCollapsed = true;
	});

	// Filters
	const DATE_OPTIONS = [
		{ value: 'today', label: 'Today', maxDays: 0 },
		{ value: '7d', label: 'Last 7 days', maxDays: 7 },
		{ value: '30d', label: 'Last 30 days', maxDays: 30 },
		{ value: '3m', label: 'Last 3 months', maxDays: 90 },
		{ value: 'older', label: 'Older than 3 months', maxDays: Infinity }
	];

	const ownerFilter = new SvelteSet<string>();
	let createdFilter = $state('');
	let updatedFilter = $state('');
	let countMin = $state('');
	let countMax = $state('');

	const owners = $derived([...new Set(surface.lists.map((list) => list.owner))]);
	const activeFilterCount = $derived(
		(ownerFilter.size > 0 ? 1 : 0) +
			(createdFilter ? 1 : 0) +
			(updatedFilter ? 1 : 0) +
			(countMin !== '' || countMax !== '' ? 1 : 0)
	);

	function matchesDate(filter: string, isoDate: string): boolean {
		if (!filter) return true;
		const option = DATE_OPTIONS.find((candidate) => candidate.value === filter);
		if (!option) return true;
		// "Today" is the current calendar day, not the last 24 hours.
		if (option.value === 'today') {
			return new Date(isoDate).toDateString() === new Date().toDateString();
		}
		const ageDays = (Date.now() - new Date(isoDate).getTime()) / 86_400_000;
		return option.value === 'older' ? ageDays > 90 : ageDays <= option.maxDays;
	}

	function matchesCount(list: ContactList): boolean {
		const count = memberCount(list);
		const min = Number.parseInt(countMin, 10);
		const max = Number.parseInt(countMax, 10);
		if (!Number.isNaN(min) && count < min) return false;
		if (!Number.isNaN(max) && count > max) return false;
		return true;
	}

	function clearFilters() {
		ownerFilter.clear();
		createdFilter = '';
		updatedFilter = '';
		countMin = '';
		countMax = '';
	}

	const visibleLists = $derived(
		surface.lists
			.filter(
				(list) =>
					list.type === listType &&
					list.name.toLowerCase().includes(search.trim().toLowerCase()) &&
					(ownerFilter.size === 0 || ownerFilter.has(list.owner)) &&
					matchesDate(createdFilter, list.createdAt) &&
					matchesDate(updatedFilter, list.updatedAt) &&
					matchesCount(list)
			)
			.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
	);

	// Rows actually rendered — collapsing folds everything except the active
	// list's row, which must always stay visible.
	const shownLists = $derived(listsCollapsed ? (activeList ? [activeList] : []) : visibleLists);

	// Only search/filters hiding every list gets an empty state — a workspace
	// without lists just shows the "All" item with the New list button below.
	const hasLists = $derived(surface.lists.some((list) => list.type === listType));
	const narrowing = $derived(search.trim() !== '' || activeFilterCount > 0);

	function resetSearchAndFilters() {
		search = '';
		clearFilters();
	}

	function memberCount(list: { id: string; type: ListType }): number {
		const members = list.type === 'company' ? surface.companies : surface.contacts;
		return members.filter((member) => member.listIds.includes(list.id)).length;
	}

	// --- New list ------------------------------------------------------------
	// The button opens a small form asking for the name (plus icon/color on
	// Leads) instead of dropping an "Untitled list" — CRM lists especially
	// can't be renamed afterwards, they're managed in HubSpot.
	let newListOpen = $state(false);
	let newList = $state(newListDraft());

	function onNewListOpenChange(open: boolean) {
		newListOpen = open;
		if (open) newList = newListDraft();
	}

	function createNewList() {
		if (!newList.name.trim()) return;
		const list = surface.createList(listType, newList);
		newListOpen = false;
		goto(surface.listPath(list));
	}

	// --- Bulk selection ---------------------------------------------------
	// Checked list ids; any selection switches the sidebar to bulk mode.
	const selectedIds = new SvelteSet<string>();
	const selecting = $derived(selectedIds.size > 0);

	// Switching tabs shows a different set of lists — the selection resets.
	$effect(() => {
		void listType;
		selectedIds.clear();
	});

	function toggleSelected(list: ContactList, checked: boolean) {
		if (checked) selectedIds.add(list.id);
		else selectedIds.delete(list.id);
	}

	const moveTargets = $derived(
		surface.lists.filter((list) => list.type === listType && !selectedIds.has(list.id))
	);

	function entityLabel(count: number): string {
		if (listType === 'company') return count === 1 ? 'company' : 'companies';
		return count === 1 ? 'contact' : 'contacts';
	}

	/** Moves every member of the selected lists into `target` — or, with no
	 * target, just out of the selected lists (they stay under "All"). */
	function moveMembersTo(target: ContactList | null) {
		const pool = listType === 'company' ? surface.companies : surface.contacts;
		const members = pool.filter((member) => member.listIds.some((id) => selectedIds.has(id)));
		for (const member of members) {
			for (const id of selectedIds) removeFromList(member, id);
			if (target) addToList(member, target.id);
		}
		selectedIds.clear();
		const label = `${members.length} ${entityLabel(members.length)}`;
		if (target) {
			toast.success(`Moved ${label} to “${target.name}”`, {
				action: { label: 'View list', onClick: () => goto(surface.listPath(target)) }
			});
		} else {
			toast.success(`Moved ${label} out of their lists`);
		}
	}

	// People (deduplicated) across every selected list — the bulk Enrich scope.
	const selectedContacts = $derived(
		listType === 'people'
			? surface.contacts.filter((contact) => contact.listIds.some((id) => selectedIds.has(id)))
			: []
	);

	function bulkEnrich(fields: EnrichField[], listId?: string) {
		const contacts = selectedContacts;
		const job = surface.startEnrichment(contacts, fields, listId);
		selectedIds.clear();
		toast.success(`Enrichment started on ${contacts.length} ${entityLabel(contacts.length)}`, {
			action: { label: 'View job', onClick: () => (enrichmentUi.selectedJobId = job.id) }
		});
	}

	// Deletes go through a confirmation dialog — single (context menu) or
	// bulk (selection footer) both stage the lists here first.
	let pendingDelete = $state<ContactList[]>([]);

	function confirmDelete() {
		const lists = pendingDelete;
		const wasActive = lists.some((list) => list.id === page.params.listId);
		for (const list of lists) {
			selectedIds.delete(list.id);
			surface.deleteList(list.id);
		}
		pendingDelete = [];
		toast.success(
			lists.length === 1 ? `Deleted “${lists[0].name}”` : `Deleted ${lists.length} lists`
		);
		if (wasActive) goto(surface.basePath(listType));
	}

	// --- Edit popover (name and color) --------------------------------------
	let editingId = $state<string | null>(null);
	const editingList = $derived(surface.lists.find((list) => list.id === editingId));
	const colors = Object.keys(LIST_COLORS) as ListColor[];

	function commitName(list: ContactList, value: string) {
		const name = value.trim();
		if (name && name !== list.name) {
			list.name = name;
			touchList(list);
		}
	}
</script>

<!-- Width and right divider come from the resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<!-- Fixed h-14 keeps the tabs row flush with the leads header's. -->
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
		{#each TABS as tab (tab.type)}
			<a
				href={tab.href}
				class={cn(
					'flex h-8 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors',
					listType === tab.type ? 'bg-fe-grey-100 text-fe-grey-900' : 'text-fe-grey-700 hover:bg-fe-grey-50'
				)}
				aria-current={listType === tab.type ? 'page' : undefined}
			>
				{tab.label}
			</a>
		{/each}
	</div>

	<!-- "All" is the section root (no list selected) — the default view. It
	     leads the Lists section, sitting above the collapsible header so it
	     stays reachable while the lists are folded. -->
	<div class="flex shrink-0 flex-col px-3 pt-3">
		<a
			href={surface.basePath(listType)}
			aria-current={allActive ? 'page' : undefined}
			class={cn(
				'flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 transition-colors',
				allActive ? 'border-border bg-accent' : 'border-transparent hover:bg-accent'
			)}
		>
			<span class="flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-fe-grey-100">
				<Icon
					name={listType === 'company' ? 'domain' : 'group'}
					class="text-[14px] text-fe-grey-600"
				/>
			</span>
			<span class="flex min-w-0 flex-1 flex-col">
				<span class="truncate text-sm font-medium text-fe-grey-950">
					{listType === 'company' ? surface.labels.allCompanies : surface.labels.allPeople}
				</span>
				<span class="truncate text-xs text-fe-grey-600">
					{listType === 'company'
						? surface.labels.allCompaniesDescription
						: surface.labels.allPeopleDescription}
				</span>
			</span>
			<span
				class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
			>
				<Icon
					name={listType === 'company' ? 'domain' : 'group'}
					class="text-[14px] text-fe-grey-600 opacity-60"
				/>
				<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
					{formatCount(listType === 'company' ? surface.companies.length : surface.contacts.length)}
				</span>
			</span>
		</a>
	</div>

	<!-- Collapsible "Lists" section: header, then search and the list rows. -->
	<div class="flex items-center px-4 pt-3">
		<button
			type="button"
			class="flex cursor-pointer items-center gap-1 text-xs font-medium text-fe-grey-600 transition-colors hover:text-fe-grey-900"
			aria-expanded={!listsCollapsed}
			onclick={() => (listsCollapsed = !listsCollapsed)}
		>
			Lists
			<Icon
				name="expand_more"
				class={cn('text-[16px] transition-transform', listsCollapsed && '-rotate-90')}
			/>
		</button>
	</div>

	{#if !listsCollapsed}
		<header class="flex items-center gap-0 px-3 pt-2">
			<div class="relative min-w-0 flex-1">
				<Icon
					name="search"
					class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[16px] text-fe-grey-600 opacity-70"
				/>
				<input
					bind:value={search}
					type="text"
					placeholder="List name..."
					class="h-8 w-full rounded-md border border-border bg-white pr-2.5 pl-8 text-sm shadow-2xs outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-3 focus:ring-ring/50"
				/>
			</div>
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							variant="ghost"
							size="icon-sm"
							class="relative"
							aria-label="Filter lists"
							{...props}
						>
							<Icon name="filter_list" class="text-[16px] text-fe-grey-600" />
							{#if activeFilterCount > 0}
								<span
									class="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-fe-brand-600 text-[9px] font-semibold text-white"
								>
									{activeFilterCount}
								</span>
							{/if}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-48">
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="person" class="text-fe-grey-600" />
							Owner
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44">
							{#each owners as owner (owner)}
								<DropdownMenu.CheckboxItem
									checked={ownerFilter.has(owner)}
									closeOnSelect={false}
									onCheckedChange={(checked) => {
										if (checked) ownerFilter.add(owner);
										else ownerFilter.delete(owner);
									}}
								>
									{owner === CURRENT_USER ? `${owner} (you)` : owner}
								</DropdownMenu.CheckboxItem>
							{/each}
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="event" class="text-fe-grey-600" />
							Created
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-48">
							<DropdownMenu.RadioGroup bind:value={createdFilter}>
								{#each DATE_OPTIONS as option (option.value)}
									<DropdownMenu.RadioItem value={option.value} closeOnSelect={false}>
										{option.label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								disabled={!createdFilter}
								closeOnSelect={false}
								onclick={() => (createdFilter = '')}
							>
								Any time
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="update" class="text-fe-grey-600" />
							Updated
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-48">
							<DropdownMenu.RadioGroup bind:value={updatedFilter}>
								{#each DATE_OPTIONS as option (option.value)}
									<DropdownMenu.RadioItem value={option.value} closeOnSelect={false}>
										{option.label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								disabled={!updatedFilter}
								closeOnSelect={false}
								onclick={() => (updatedFilter = '')}
							>
								Any time
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name={listType === 'company' ? 'domain' : 'group'} class="text-fe-grey-600" />
							{listType === 'company' ? 'Company count' : 'People count'}
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44 p-2">
							<div class="flex items-center gap-1.5">
								<input
									bind:value={countMin}
									type="number"
									min="0"
									placeholder="Min"
									aria-label="Minimum count"
									class="h-7 w-full min-w-0 rounded-md border border-border bg-white px-2 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
									onkeydown={(event) => event.stopPropagation()}
								/>
								<span class="text-xs text-fe-grey-600">to</span>
								<input
									bind:value={countMax}
									type="number"
									min="0"
									placeholder="Max"
									aria-label="Maximum count"
									class="h-7 w-full min-w-0 rounded-md border border-border bg-white px-2 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
									onkeydown={(event) => event.stopPropagation()}
								/>
							</div>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Separator />
					<DropdownMenu.Item disabled={activeFilterCount === 0} onclick={clearFilters}>
						<Icon name="filter_list_off" class="text-fe-grey-600" />
						Clear filters
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		</header>
	{/if}

	<section class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		{#if !listsCollapsed || shownLists.length > 0}
			<nav class="flex flex-col gap-0.5 p-3 pb-0">
				{#if !listsCollapsed && visibleLists.length === 0 && hasLists && narrowing}
					<Empty.Root>
						<Empty.Header>
							<Empty.Title class="text-base">No lists found</Empty.Title>
							<Empty.Description class="text-sm">
								Adjust your search or filters to see your lists.
							</Empty.Description>
						</Empty.Header>
						<Empty.Content>
							<div class="flex items-center gap-2">
								<Button variant="outline" size="xs" onclick={resetSearchAndFilters}>
									<Icon name="filter_list_off" class="text-[16px] opacity-60" />
									Clear filters
								</Button>
							</div>
						</Empty.Content>
					</Empty.Root>
				{/if}
				{#each shownLists as list (list.id)}
					{@const active = page.params.listId === list.id}
					{@const checked = selectedIds.has(list.id)}
					<ContextMenu.Root>
						<ContextMenu.Trigger>
							{#snippet child({ props })}
								<a
									{...props}
									href={active ? surface.basePath(list.type) : surface.listPath(list)}
									data-list-id={list.id}
									class={cn(
										'group flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 transition-colors',
										active ? 'border-border bg-accent' : 'border-transparent hover:bg-accent'
										// !active && page.params.listId && 'opacity-50 hover:opacity-50'
									)}
									onclick={(event) => {
										// A click on the checkbox toggles selection, not navigation.
										if (
											event.target instanceof Element &&
											event.target.closest('[data-slot=checkbox]')
										) {
											event.preventDefault();
											event.stopPropagation();
										}
									}}
								>
									<!-- The checkbox swaps in for the icon on hover — and stays on
								     every row while a selection is active. -->
									<span class="flex size-5 shrink-0 items-center justify-center">
										<ListIcon
											icon={list.icon}
											color={list.color}
											class={cn(
												'size-5 rounded-[4px]',
												selecting ? 'hidden' : 'group-hover:hidden'
											)}
										/>
										<Checkbox
											{checked}
											onCheckedChange={(next) => toggleSelected(list, next)}
											aria-label={`Select ${list.name}`}
											class={cn(selecting ? 'flex' : 'hidden group-hover:flex')}
										/>
									</span>
									<span class="flex min-w-0 flex-1 flex-col">
										<span class="truncate text-sm font-medium text-fe-grey-950">{list.name}</span>
										<span class="truncate text-xs text-fe-grey-600">
											{list.owner}
										</span>
									</span>

									<!-- {#if active}
									<Button variant="link" size="xs" class="ml-auto px-0">Clear</Button>
								{/if} -->

									<span
										class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
									>
										<Icon
											name={list.type === 'company' ? 'domain' : 'group'}
											class="text-[14px] text-fe-grey-600 opacity-60"
										/>
										<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
											{formatCount(memberCount(list))}
										</span>
									</span>
								</a>
							{/snippet}
						</ContextMenu.Trigger>
						<ContextMenu.Content
							class="w-44"
							onCloseAutoFocus={(event) => {
								// Keep focus free for the edit popover's name input.
								if (editingId) event.preventDefault();
							}}
						>
							<ContextMenu.Item onclick={() => toggleSelected(list, !checked)}>
								<Icon name="check_box" class="text-fe-grey-600" />
								{checked ? 'Deselect' : 'Select'}
							</ContextMenu.Item>
							{#if surface.id === 'crm'}
								<!-- HubSpot lists are edited, renamed and deleted in HubSpot. -->
								<ContextMenu.Item>
									<Icon name="custom-hubspot" />
									View in HubSpot
								</ContextMenu.Item>
							{:else}
								<ContextMenu.Item onclick={() => (editingId = list.id)}>
									<Icon name="edit" class="text-fe-grey-600" />
									Edit
								</ContextMenu.Item>
								<ContextMenu.Separator />
								<ContextMenu.Item variant="destructive" onclick={() => (pendingDelete = [list])}>
									<Icon name="delete" />
									Delete
								</ContextMenu.Item>
							{/if}
						</ContextMenu.Content>
					</ContextMenu.Root>
				{/each}
			</nav>
		{/if}

		<!-- Last item of the scroll view, right below the lists — sticks to
		     the bottom edge only once the list is long enough to push it out
		     of view. -->
		<footer class="sticky bottom-0 shrink-0 bg-white p-3">
			{#if selecting}
				<div class="flex flex-col gap-2">
					<div class="flex items-center justify-between pl-1">
						<span class="text-xs font-medium text-fe-grey-700">
							{selectedIds.size}
							{selectedIds.size === 1 ? 'list' : 'lists'} selected
						</span>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Clear selection"
							onclick={() => selectedIds.clear()}
						>
							<Icon name="close" class="text-[16px] text-fe-grey-600" />
						</Button>
					</div>
					<div class="flex items-center gap-2">
						<!-- CRM lists (and their memberships) are managed in HubSpot —
					     Enrich is the only bulk action there. -->
						{#if surface.id !== 'crm'}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<Button variant="outline" size="sm" class="min-w-0 flex-1" {...props}>
											<Icon name="drive_file_move" class="text-[16px] opacity-60" />
											<span class="truncate">
												Move {listType === 'company' ? 'companies' : 'contacts'} to...
											</span>
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="start" class="w-56">
									<!-- "No list" pulls members out of the selected lists — they
								     stay in the workspace under "All". -->
									<DropdownMenu.Item onclick={() => moveMembersTo(null)}>
										<span
											class="flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-fe-grey-100"
										>
											<Icon name="folder_off" class="text-[14px] text-fe-grey-600" />
										</span>
										<span class="truncate">No list</span>
									</DropdownMenu.Item>
									{#if moveTargets.length > 0}
										<DropdownMenu.Separator />
										{#each moveTargets as target (target.id)}
											<DropdownMenu.Item onclick={() => moveMembersTo(target)}>
												<ListIcon
													icon={target.icon}
													color={target.color}
													class="size-5 rounded-[4px]"
												/>
												<span class="truncate">{target.name}</span>
											</DropdownMenu.Item>
										{/each}
									{/if}
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}

						<!-- Enrichment runs on people only — company lists get no Enrich. -->
						{#if listType === 'people'}
							<DropdownMenu.Root>
								<DropdownMenu.Trigger>
									{#snippet child({ props })}
										<Button
											size="sm"
											class={cn(surface.id === 'crm' && 'min-w-0 flex-1')}
											disabled={selectedContacts.length === 0}
											{...props}
										>
											<Icon name="auto_awesome" class="opacity-75" />
											Enrich
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
								<DropdownMenu.Content align="start" class="w-64">
									<EnrichMenu
										count={selectedContacts.length}
										subjectLabel={`${selectedContacts.length} ${entityLabel(selectedContacts.length)}`}
										preselectedListId={selectedIds.size === 1 ? [...selectedIds][0] : null}
										onEnrich={bulkEnrich}
									/>
								</DropdownMenu.Content>
							</DropdownMenu.Root>
						{/if}

						{#if surface.id !== 'crm'}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											variant="destructive"
											size="icon-sm"
											aria-label="Delete selected lists"
											onclick={() =>
												(pendingDelete = surface.lists.filter((list) => selectedIds.has(list.id)))}
										>
											<Icon name="delete" class="text-[16px]" />
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content side="top">
									Delete {selectedIds.size === 1 ? 'list' : 'lists'}
								</Tooltip.Content>
							</Tooltip.Root>
						{/if}
					</div>
				</div>
			{:else}
				<Popover.Root open={newListOpen} onOpenChange={onNewListOpenChange}>
					<Popover.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="secondary"
								size="sm"
								class="w-full bg-fe-brand-50 text-primary hover:bg-fe-brand-100 hover:text-primary"
							>
								<Icon name="add" class="text-[18px] opacity-60" />
								{surface.labels.newList}
							</Button>
						{/snippet}
					</Popover.Trigger>
					<Popover.Content side="top" align="start" sideOffset={8} class="w-64 gap-3 p-3">
						{#if surface.id === 'crm'}
							<!-- HubSpot lists keep their fixed grey folder — name only. -->
							<div class="flex items-center gap-1.5">
								<ListIcon icon="folder" class="size-7 shrink-0 rounded-md" />
								<input
									bind:value={newList.name}
									type="text"
									placeholder="List name..."
									aria-label="New list name"
									class="h-7 w-full rounded-md border border-border bg-white px-2 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
									{@attach (node: HTMLInputElement) => node.focus()}
									onkeydown={(event) => {
										if (event.key === 'Enter') createNewList();
									}}
								/>
							</div>
						{:else}
							<NewListForm bind:draft={newList} />
						{/if}
						<Button
							size="sm"
							class="w-full"
							disabled={!newList.name.trim()}
							onclick={createNewList}
						>
							Create list
						</Button>
					</Popover.Content>
				</Popover.Root>
			{/if}
		</footer>
	</section>
</aside>

<!-- Edit popover — name and color, anchored to the right-clicked row. -->
{#if editingList}
	{@const list = editingList}
	<Popover.Root open onOpenChange={(next) => (editingId = next ? editingId : null)}>
		<Popover.Content
			customAnchor={`[data-list-id="${list.id}"]`}
			side="right"
			align="start"
			sideOffset={8}
			class="w-64 gap-3 p-3"
		>
			<div class="flex items-center gap-1.5">
				<ListIcon icon={list.icon} color={list.color} class="size-8 shrink-0 rounded-md" />
				<input
					value={list.name}
					type="text"
					aria-label="List name"
					class="h-8 w-full min-w-0 rounded-md border border-border bg-white px-2 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-3 focus:ring-ring/50"
					{@attach (node: HTMLInputElement) => {
						node.focus();
						node.select();
					}}
					onblur={(event) => commitName(list, event.currentTarget.value)}
					onkeydown={(event) => {
						if (event.key === 'Enter') {
							commitName(list, event.currentTarget.value);
							editingId = null;
						}
					}}
				/>
			</div>
			<div class="flex items-center justify-between px-0.5">
				{#each colors as color (color)}
					<button
						type="button"
						class={cn(
							'flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110',
							LIST_COLORS[color].swatch
						)}
						aria-label={`Set color to ${color}`}
						aria-pressed={list.color === color}
						onclick={() => {
							list.color = color;
							touchList(list);
						}}
					>
						{#if list.color === color}
							<Icon name="check" class="text-[14px] text-white" />
						{/if}
					</button>
				{/each}
			</div>
			<div class="max-h-36 overflow-y-auto rounded-md border border-border p-1">
				<div class="grid grid-cols-8">
					{#each LIST_ICONS as option (option.name)}
						<button
							type="button"
							class={cn(
								'flex size-7 items-center justify-center rounded-md hover:bg-fe-grey-100',
								LIST_COLORS[list.color].icon,
								list.icon === option.name && LIST_COLORS[list.color].chip
							)}
							title={option.label}
							aria-label={`Set icon to ${option.label}`}
							onclick={() => {
								list.icon = option.name;
								touchList(list);
							}}
						>
							<Icon name={option.name} class="text-[18px]" />
						</button>
					{/each}
				</div>
			</div>
		</Popover.Content>
	</Popover.Root>
{/if}

<!-- Delete confirmation — shared by the context menu and the bulk footer. -->
<AlertDialog.Root
	open={pendingDelete.length > 0}
	onOpenChange={(open) => {
		if (!open) pendingDelete = [];
	}}
>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header class="w-full items-start! justify-start! text-start!">
			<AlertDialog.Title class="w-full items-start! justify-start! text-start!">
				{pendingDelete.length === 1
					? `Delete “${pendingDelete[0].name}”?`
					: `Delete ${pendingDelete.length} lists?`}
			</AlertDialog.Title>
			<AlertDialog.Description class="w-full items-start! justify-start! text-start!">
				This will permanently delete
				{pendingDelete.length === 1 ? 'this list' : 'these lists'}. The
				{listType === 'company' ? 'companies' : 'contacts'} in
				{pendingDelete.length === 1 ? 'it' : 'them'} stay in your workspace.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={confirmDelete}>Delete</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

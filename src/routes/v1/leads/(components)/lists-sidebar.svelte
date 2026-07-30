<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		basePath,
		createList,
		CURRENT_USER,
		db,
		formatCount,
		listPath,
		type ContactList,
		type ListType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import ListIcon from '../../(components)/list-icon.svelte';

	let search = $state('');

	const TABS: Array<{ type: ListType; label: string; href: string }> = [
		{ type: 'people', label: 'People', href: basePath('people') },
		{ type: 'company', label: 'Companies', href: basePath('company') }
	];

	// The active tab is the URL section — the single source of truth.
	const listType = $derived<ListType>(
		page.url.pathname.startsWith(basePath('company')) ? 'company' : 'people'
	);

	// No list in the URL means the section root ("All") view is active.
	const allActive = $derived(!page.params.listId);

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

	const owners = $derived([...new Set(db.lists.map((list) => list.owner))]);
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
		db.lists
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

	// No list of this type exists at all vs. search/filters hiding them all —
	// the two cases get different empty states below.
	const hasLists = $derived(db.lists.some((list) => list.type === listType));
	const narrowing = $derived(search.trim() !== '' || activeFilterCount > 0);

	function resetSearchAndFilters() {
		search = '';
		clearFilters();
	}

	function memberCount(list: { id: string; type: ListType }): number {
		const members = list.type === 'company' ? db.companies : db.contacts;
		return members.filter((member) => member.listIds.includes(list.id)).length;
	}

	function onNewList() {
		const list = createList(listType);
		goto(listPath(list));
	}
</script>

<!-- Width and right divider come from the resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<!-- Fixed h-14 keeps the bottom border flush with the leads header's. -->
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-grey-200 px-3">
		{#each TABS as tab (tab.type)}
			<a
				href={tab.href}
				class={cn(
					'flex h-8 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-sm font-medium transition-colors',
					listType === tab.type ? 'bg-grey-100 text-grey-900' : 'text-grey-700 hover:bg-grey-50'
				)}
				aria-current={listType === tab.type ? 'page' : undefined}
			>
				{tab.label}
			</a>
		{/each}
	</div>

	<header class="flex items-center gap-0 px-3 pt-3">
		<div class="relative min-w-0 flex-1">
			<Icon
				name="search"
				class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[16px] text-grey-600 opacity-70"
			/>
			<input
				bind:value={search}
				type="text"
				placeholder="List name..."
				class="h-8 w-full rounded-md border border-grey-200 bg-white pr-2.5 pl-8 text-sm shadow-2xs outline-none placeholder:text-grey-600 focus:border-ring focus:ring-3 focus:ring-ring/50"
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
						<Icon name="filter_list" class="text-[16px] text-grey-600" />
						{#if activeFilterCount > 0}
							<span
								class="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-brand-600 text-[9px] font-semibold text-white"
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
						<Icon name="person" class="text-grey-600" />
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
						<Icon name="event" class="text-grey-600" />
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
						<Icon name="update" class="text-grey-600" />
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
						<Icon name={listType === 'company' ? 'domain' : 'group'} class="text-grey-600" />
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
								class="h-7 w-full min-w-0 rounded-md border border-grey-200 bg-white px-2 text-sm outline-none placeholder:text-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
								onkeydown={(event) => event.stopPropagation()}
							/>
							<span class="text-xs text-grey-600">to</span>
							<input
								bind:value={countMax}
								type="number"
								min="0"
								placeholder="Max"
								aria-label="Maximum count"
								class="h-7 w-full min-w-0 rounded-md border border-grey-200 bg-white px-2 text-sm outline-none placeholder:text-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
								onkeydown={(event) => event.stopPropagation()}
							/>
						</div>
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>

				<DropdownMenu.Separator />
				<DropdownMenu.Item disabled={activeFilterCount === 0} onclick={clearFilters}>
					<Icon name="filter_list_off" class="text-grey-600" />
					Clear filters
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</header>

	<section class="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
		<nav class="flex flex-col gap-0.5">
			<!-- "All" is the section root (no list selected) — the default view. -->
			<a
				href={basePath(listType)}
				aria-current={allActive ? 'page' : undefined}
				class={cn(
					'flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 transition-colors',
					allActive ? 'bg-grey-100 hover:bg-grey-50' : 'border-transparent hover:bg-accent',
					!allActive && 'opacity-50 hover:opacity-50'
				)}
			>
				<span class="flex size-5 shrink-0 items-center justify-center rounded-[4px] bg-grey-100">
					<Icon
						name={listType === 'company' ? 'domain' : 'group'}
						class="text-[14px] text-grey-600"
					/>
				</span>
				<span class="flex min-w-0 flex-1 flex-col">
					<span class="truncate text-sm font-medium text-grey-950">
						{listType === 'company' ? 'All companies' : 'All people'}
					</span>
					<span class="truncate text-xs text-grey-600">
						{listType === 'company' ? 'Every company' : 'Everyone'} in your workspace
					</span>
				</span>
				<span
					class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-grey-200 bg-white px-1.5"
				>
					<Icon
						name={listType === 'company' ? 'domain' : 'group'}
						class="text-[14px] text-grey-600 opacity-60"
					/>
					<span class="text-xs font-medium text-grey-700 tabular-nums">
						{formatCount(listType === 'company' ? db.companies.length : db.contacts.length)}
					</span>
				</span>
			</a>

			{#if visibleLists.length === 0}
				{#if hasLists && narrowing}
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
				{:else}
					<Empty.Root>
						<Empty.Header>
							<Empty.Title class="text-base">No lists yet</Empty.Title>
							<Empty.Description class="text-sm">
								Create lists to organize your leads.
							</Empty.Description>
						</Empty.Header>
						<Empty.Content>
							<div class="flex items-center gap-2">
								<Button variant="outline" size="sm" onclick={onNewList}>
									<Icon name="add" class="text-[16px] opacity-60" />
									Create a list
								</Button>
							</div>
						</Empty.Content>
					</Empty.Root>
				{/if}
			{/if}
			{#each visibleLists as list (list.id)}
				{@const active = page.params.listId === list.id}
				<a
					href={active ? basePath(list.type) : listPath(list)}
					class={cn(
						'flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 transition-colors',
						active ? 'bg-grey-100 hover:bg-grey-50' : 'border-transparent hover:bg-accent',
						!active && page.params.listId && 'opacity-50 hover:opacity-50'
					)}
				>
					<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="truncate text-sm font-medium text-grey-950">{list.name}</span>
						<span class="truncate text-xs text-grey-600">
							{list.owner}
						</span>
					</span>

					{#if active}
						<Button variant="link" size="xs" class="ml-auto px-0">Clear</Button>
					{/if}

					<span
						class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-grey-200 bg-white px-1.5"
					>
						<Icon
							name={list.type === 'company' ? 'domain' : 'group'}
							class="text-[14px] text-grey-600 opacity-60"
						/>
						<span class="text-xs font-medium text-grey-700 tabular-nums">
							{formatCount(memberCount(list))}
						</span>
					</span>
				</a>
			{/each}
		</nav>
	</section>

	{#if hasLists}
		<!-- Outside the scroll container so it stays pinned while lists scroll. -->
		<footer class="shrink-0 border-t border-grey-200 p-3">
			<Button
				variant="secondary"
				size="sm"
				class="w-full bg-brand-50 text-primary hover:bg-brand-100 hover:text-primary"
				onclick={onNewList}
			>
				<Icon name="add" class="text-[18px] opacity-60" />
				New list
			</Button>
		</footer>
	{/if}
</aside>

<script lang="ts">
	import type { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		basePath,
		createList,
		db,
		fieldAttempted,
		jobLeadsPath,
		fieldPending,
		fieldValues,
		leadForSearchPerson,
		listPath,
		startSearchEnrichment,
		type Contact,
		type ContactList,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import {
		leadInputFor,
		searchCompanyOf,
		type SearchCompany,
		type SearchPerson,
		type SearchTab
	} from '$lib/data/search';
	import { cn } from '$lib/utils';
	import EnrichDropdown from '../../(components)/enrich-dropdown.svelte';
	import type { EnrichField } from '../../(components)/enrich-fields';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import FieldValues from '../../(components)/field-values.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import ListPicker from '../../(components)/list-picker.svelte';
	import { newListDraft } from '../../(components)/new-list-form.svelte';

	let {
		tab,
		people,
		companies,
		selected,
		onPushToCrm,
		onAddToList
	}: {
		tab: SearchTab;
		/** Rows of the current page only — pagination lives in the parent. */
		people: SearchPerson[];
		companies: SearchCompany[];
		/** Checked row ids, owned by the parent so bulk actions can see them. */
		selected: SvelteSet<string>;
		onPushToCrm: (ids: string[]) => void;
		/** Saves the row as a lead and adds it to the list. */
		onAddToList: (ids: string[], list: ContactList) => void;
	} = $props();

	// Same columns as the leads people/companies tables so both sections read
	// identically — only the contact cells differ (locked behind enrichment).
	const PEOPLE_COLUMNS = [
		{ key: 'name', label: 'Name', icon: 'person' },
		{ key: 'jobTitle', label: 'Job title', icon: 'work' },
		{ key: 'company', label: 'Company', icon: 'domain' },
		{
			key: 'mobileNumber',
			label: 'Phone number',
			icon: 'custom-phone',
			locked: true,
			enrichChip: 'bg-brand-100'
		},
		{
			key: 'workEmail',
			label: 'Work email',
			icon: 'custom-work_email',
			locked: true,
			enrichChip: 'bg-pink-100'
		},
		{
			key: 'personalEmail',
			label: 'Personal email',
			icon: 'custom-personal_email',
			locked: true,
			enrichChip: 'bg-blue-100'
		},
		{ key: 'location', label: 'Location', icon: 'place' },
		{ key: 'socialUrl', label: 'Social URL', icon: 'link' },
		{ key: 'companyHeadcount', label: 'Company headcount', icon: 'groups' },
		{ key: 'companyLocation', label: 'Company location', icon: 'pin_drop' },
		{ key: 'companyIndustry', label: 'Company industry', icon: 'category' },
		{ key: 'companyFunding', label: 'Company funding', icon: 'paid' }
	];

	const COMPANY_COLUMNS = [
		{ key: 'name', label: 'Name', icon: 'domain' },
		{ key: 'website', label: 'Website', icon: 'language' },
		{ key: 'socialUrl', label: 'Social URL', icon: 'link' },
		{ key: 'headcount', label: 'Headcount', icon: 'groups' },
		{ key: 'location', label: 'Location', icon: 'pin_drop' },
		{ key: 'industry', label: 'Industry', icon: 'category' },
		{ key: 'funding', label: 'Funding', icon: 'paid' }
	];

	const columns = $derived(tab === 'people' ? PEOPLE_COLUMNS : COMPANY_COLUMNS);
	const rowIds = $derived(
		tab === 'people' ? people.map((person) => person.id) : companies.map((company) => company.id)
	);

	// Same sizing as the leads data table: 88px checkbox + row actions
	// column, 220px data columns.
	const GRID_TEMPLATE = $derived(`88px repeat(${columns.length}, 220px)`);
	const MIN_WIDTH = $derived(88 + columns.length * 220);

	const allSelected = $derived(rowIds.length > 0 && rowIds.every((id) => selected.has(id)));
	const someSelected = $derived(rowIds.some((id) => selected.has(id)));

	function toggleAll() {
		if (allSelected) for (const id of rowIds) selected.delete(id);
		else for (const id of rowIds) selected.add(id);
	}

	function personCell(person: SearchPerson, company: SearchCompany, key: string): string {
		switch (key) {
			case 'jobTitle':
				return person.jobTitle;
			case 'location':
				return person.location;
			case 'socialUrl':
				return person.socialUrl || '—';
			case 'companyHeadcount':
				return company.headcount;
			case 'companyLocation':
				return company.headquarters;
			case 'companyIndustry':
				return company.industry;
			default:
				return company.funding;
		}
	}

	/** Saves the person as a lead and starts the job on them. */
	function enrich(person: SearchPerson, fields: EnrichField[], listId?: string) {
		const job = startSearchEnrichment(leadInputFor(person), fields, listId);
		toast.success(`Enrichment started on ${person.name}`, {
			action: {
				label: 'View in lists',
				onClick: () => {
					// Land on the people view already filtered by this job.
					enrichmentUi.selectedJobId = job.id;
					goto(jobLeadsPath(job));
				}
			}
		});
	}

	/** Hover text for the "saved to leads" indicator on a person's name. */
	function savedTitle(lead: Contact): string {
		const names = db.lists
			.filter((list) => lead.listIds.includes(list.id))
			.map((list) => list.name);
		return names.length > 0 ? `Saved to ${names.join(', ')}` : 'Saved to leads';
	}

	/** Where the saved indicator links: the lead's first list, or all people. */
	function savedHref(lead: Contact): string {
		const list = db.lists.find((candidate) => lead.listIds.includes(candidate.id));
		return list ? listPath(list) : basePath('people');
	}

	function companyCell(company: SearchCompany, key: string): string {
		switch (key) {
			case 'website':
				return company.domain;
			case 'socialUrl':
				return company.socialUrl || '—';
			case 'headcount':
				return company.headcount;
			case 'location':
				return company.headquarters;
			case 'industry':
				return company.industry;
			default:
				return company.funding;
		}
	}

	// --- Row actions (revealed on row hover, in the checkbox cell) ---------
	// Keeps the action strip visible while its "More" menu is open, even
	// once the pointer leaves the row.
	let actionsMenuRowId = $state<string | null>(null);
	// "New list" shows a draft form; the list is only created on confirm.
	let creatingList = $state(false);
	let draft = $state(newListDraft());
	let detailsRow = $state<{ name: string } | null>(null);

	const listType = $derived(tab === 'people' ? ('people' as const) : ('company' as const));
	const lists = $derived(db.lists.filter((list) => list.type === listType));

	function addRowToList(id: string, list: ContactList) {
		onAddToList([id], list);
		actionsMenuRowId = null;
	}
</script>

{#snippet rowActions(id: string, name: string)}
	<div
		class={cn(
			'ml-auto flex items-center gap-0.5 opacity-0 transition-opacity',
			'pointer-events-none group-hover/row:pointer-events-auto group-hover/row:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100',
			actionsMenuRowId === id && 'pointer-events-auto opacity-100'
		)}
	>
		<DropdownMenu.Root
			open={actionsMenuRowId === id}
			onOpenChange={(open) => {
				actionsMenuRowId = open ? id : null;
				if (open) {
					creatingList = false;
					draft = newListDraft();
				}
			}}
		>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props: tooltipProps })}
						<DropdownMenu.Trigger {...tooltipProps}>
							{#snippet child({ props })}
								<Button
									variant="ghost"
									size="icon-xs"
									class="size-6"
									aria-label={`Actions for ${name}`}
									{...props}
								>
									<Icon name="more_horiz" class="text-base text-grey-600" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content side="top">Actions</Tooltip.Content>
			</Tooltip.Root>
			<DropdownMenu.Content align="start" class="w-56">
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>
						<Icon name="playlist_add" class="text-grey-600" />
						Add to list
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent class="w-64">
						<ListPicker {lists} bind:draft bind:creating={creatingList}>
							{#snippet item(list)}
								<DropdownMenu.Item onclick={() => addRowToList(id, list)}>
									<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
									<span class="truncate">{list.name}</span>
								</DropdownMenu.Item>
							{/snippet}
							{#snippet formFooter()}
								<div class="flex justify-end p-1">
									<Button size="sm" onclick={() => addRowToList(id, createList(listType, draft))}>
										Add to list
									</Button>
								</div>
							{/snippet}
						</ListPicker>
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
				<DropdownMenu.Item
					onclick={() => {
						onPushToCrm([id]);
						actionsMenuRowId = null;
					}}
				>
					<Icon name="custom-hubspot" />
					Push to HubSpot
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon-xs"
						class="size-6"
						aria-label={`Open ${name} details`}
						onclick={() => (detailsRow = { name })}
					>
						<Icon name="open_in_full" class="text-sm text-grey-600" />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content side="top">Open details</Tooltip.Content>
		</Tooltip.Root>
	</div>
{/snippet}

<div class="min-h-0 flex-1 overflow-auto">
	<div
		class="grid content-start"
		style:grid-template-columns={GRID_TEMPLATE}
		style:min-width={`${MIN_WIDTH}px`}
	>
		<!-- Header row -->
		<div
			class="sticky top-0 z-20 flex h-10 items-center border-r border-b border-border bg-grey-50 pl-3"
		>
			<Checkbox
				class="size-3.5 bg-white"
				checked={allSelected}
				indeterminate={someSelected && !allSelected}
				onCheckedChange={toggleAll}
				aria-label="Select all results on this page"
			/>
		</div>
		{#each columns as column (column.key)}
			<div
				class="sticky top-0 z-20 flex h-10 items-center gap-1.5 border-r border-b border-border bg-grey-50 px-3"
			>
				{#if 'enrichChip' in column && column.enrichChip}
					<span
						class={`flex size-5 shrink-0 items-center justify-center rounded-[4px] ${column.enrichChip}`}
					>
						<Icon name={column.icon} class="text-[14px]" />
					</span>
					<span class="min-w-0 flex-1 truncate text-sm text-grey-700">{column.label}</span>
					<Button
						variant="outline"
						size="icon-xs"
						class="size-7"
						aria-label={`Enrich ${column.label.toLowerCase()}`}
					>
						<Icon name="play_arrow" class="text-[18px] text-grey-600" />
					</Button>
				{:else}
					<Icon name={column.icon} class="text-[18px] text-grey-700 opacity-50" />
					<span class="truncate text-sm text-grey-700">{column.label}</span>
				{/if}
			</div>
		{/each}

		<!-- Data rows -->
		{#if tab === 'people'}
			{#each people as person (person.id)}
				{@const company = searchCompanyOf(person)}
				{@const lead = leadForSearchPerson(person.id)}
				<div class="group/row contents">
					<div
						class="flex h-10 items-center border-r border-b border-border bg-white pr-1 pl-3 group-hover/row:bg-grey-50"
					>
						<Checkbox
							class="size-3.5"
							checked={selected.has(person.id)}
							onCheckedChange={(checked) =>
								checked === true ? selected.add(person.id) : selected.delete(person.id)}
							aria-label={`Select ${person.name}`}
						/>
						{@render rowActions(person.id, person.name)}
					</div>
					{#each columns as column (column.key)}
						<div
							class={cn(
								'flex h-10 min-w-0 items-center gap-1.5 border-r border-b border-border bg-white px-3 group-hover/row:bg-grey-50',
								column.key === 'name' && 'font-medium'
							)}
						>
							{#if 'locked' in column && column.locked}
								{@const field = column.key as EnrichmentTarget}
								{#if lead && fieldPending(lead, field)}
									<Spinner class="size-3.5 shrink-0 text-primary" />
									<span class="truncate text-sm text-grey-600">Enriching…</span>
								{:else if lead && lead[field]}
									{#if fieldAttempted(lead, field)}
										<FieldValues values={fieldValues(lead, field)} />
									{:else}
										<span class="truncate text-sm text-grey-900">{lead[field]}</span>
									{/if}
								{:else if lead && fieldAttempted(lead, field)}
									<Icon name="block" class="shrink-0 text-[14px] text-grey-400" />
									<span class="truncate text-sm text-grey-500">Not found</span>
								{:else}
									<EnrichDropdown
										field={column.key as EnrichField}
										personName={person.name}
										onEnrich={(fields, listId) => enrich(person, fields, listId)}
									/>
								{/if}
							{:else if column.key === 'company'}
								<img src={company.logoUrl} alt="" class="size-4 shrink-0 rounded-sm" />
								<span class="truncate text-sm text-grey-900">{company.name}</span>
							{:else if column.key === 'name'}
								<span class="truncate text-sm text-grey-950">{person.name}</span>
								{#if lead}
									<span title={savedTitle(lead)} class="ml-auto flex shrink-0">
										<Tooltip.Root delayDuration={0}>
											<Tooltip.Trigger>
												<Button variant="ghost" size="icon-xs" href={savedHref(lead)}>
													<Icon
														name="bookmark_added"
														class="text-[16px] text-muted-foreground/30"
													/>
												</Button>
											</Tooltip.Trigger>
											<Tooltip.Content>
												<p>{savedTitle(lead)}</p>
											</Tooltip.Content>
										</Tooltip.Root>
									</span>
								{/if}
							{:else}
								<span class="truncate text-sm text-grey-900">
									{personCell(person, company, column.key)}
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{/each}
		{:else}
			{#each companies as company (company.id)}
				<div class="group/row contents">
					<div
						class="flex h-10 items-center border-r border-b border-border bg-white pr-1 pl-3 group-hover/row:bg-grey-50"
					>
						<Checkbox
							class="size-3.5"
							checked={selected.has(company.id)}
							onCheckedChange={(checked) =>
								checked === true ? selected.add(company.id) : selected.delete(company.id)}
							aria-label={`Select ${company.name}`}
						/>
						{@render rowActions(company.id, company.name)}
					</div>
					{#each columns as column (column.key)}
						<div
							class="flex h-10 min-w-0 items-center gap-1.5 border-r border-b border-border bg-white px-3 group-hover/row:bg-grey-50"
						>
							{#if column.key === 'name'}
								<img src={company.logoUrl} alt="" class="size-4 shrink-0 rounded-sm" />
								<span class="truncate text-sm font-medium text-grey-950">{company.name}</span>
							{:else}
								<span class="truncate text-sm text-grey-900">
									{companyCell(company, column.key)}
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{/each}
		{/if}
	</div>

	{#if rowIds.length === 0}
		<div class="flex flex-col items-center gap-1 py-16 text-center">
			<Icon name="search_off" class="text-[24px] text-grey-500" />
			<p class="text-sm font-medium text-grey-900">No results</p>
			<p class="text-sm text-grey-600">Try removing some filters.</p>
		</div>
	{/if}
</div>

<!-- Details panel — empty shell for now, same as the leads table. -->
<Sheet.Root
	open={detailsRow !== null}
	onOpenChange={(open) => {
		if (!open) detailsRow = null;
	}}
>
	<Sheet.Content class="sm:max-w-md">
		<Sheet.Header>
			<Sheet.Title>{detailsRow?.name}</Sheet.Title>
			<Sheet.Description>
				{tab === 'people' ? 'Person' : 'Company'} details coming soon.
			</Sheet.Description>
		</Sheet.Header>
	</Sheet.Content>
</Sheet.Root>

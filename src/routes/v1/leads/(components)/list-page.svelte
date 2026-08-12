<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { touchList, type ListType } from '$lib/data/contacts.svelte';
	import ColumnFilters from './column-filters.svelte';
	import CompaniesTable, { COMPANY_COLUMNS } from './companies-table.svelte';
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import { activeFilters, matchesFilters } from './filters';
	import IconPicker from './icon-picker.svelte';
	import JobBreadcrumb from './job-breadcrumb.svelte';
	import JobStatusBanner from './job-status-banner.svelte';
	import LeadsHeader from './leads-header.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';
	import PeopleTable, { PEOPLE_COLUMNS } from './people-table.svelte';
	import { getSurface } from './surface';

	let { type }: { type: ListType } = $props();

	const surface = getSurface();

	const list = $derived(
		surface.lists.find(
			(candidate) => candidate.id === page.params.listId && candidate.type === type
		)
	);

	// A list opened under the wrong section redirects to its canonical URL.
	$effect(() => {
		const misplaced = surface.lists.find(
			(candidate) => candidate.id === page.params.listId && candidate.type !== type
		);
		if (misplaced) goto(surface.listPath(misplaced), { replaceState: true });
	});

	let renaming = $state(false);
	// Column filters stack on top of the list scope and job filter — shared
	// session state, so they survive navigating between lists and views.
	const filters = $derived(surface.filters[type]);

	const visiblePeople = $derived.by(() => {
		if (!list || list.type !== 'people') return [];
		const jobId = enrichmentUi.selectedJobId;
		return surface.contacts.filter(
			(contact) =>
				contact.listIds.includes(list.id) &&
				(!jobId || contact.enrichmentIds.includes(jobId)) &&
				matchesFilters(contact, filters)
		);
	});

	const visibleCompanies = $derived.by(() => {
		if (!list || list.type !== 'company') return [];
		return surface.companies.filter(
			(company) => company.listIds.includes(list.id) && matchesFilters(company, filters)
		);
	});

	const count = $derived(type === 'company' ? visibleCompanies.length : visiblePeople.length);

	// Something is narrowing the table beyond the list scope itself.
	const filtering = $derived(
		activeFilters(filters).length > 0 || (type === 'people' && enrichmentUi.selectedJobId !== null)
	);

	function clearAllFilters() {
		surface.filters[type] = [];
		enrichmentUi.selectedJobId = null;
	}

	// "Stats in table header" designs (with or without the sidebar): the
	// enrichment stats render as cards under the title/actions row, which
	// hands its divider over to them.
	const statsInHeader = $derived(
		list?.type === 'people' && prototypeSettings.enrichmentDesign !== 'sidebar'
	);

	// Bulk-action state shared between the header and the table.
	const selected = new SvelteSet<string>();
	let pageIds = $state<string[]>([]);
	const allIds = $derived(
		type === 'company' ? visibleCompanies.map((c) => c.id) : visiblePeople.map((c) => c.id)
	);

	// The component survives navigating between lists, so a stale selection
	// must not carry over to the next list.
	$effect(() => {
		void page.params.listId;
		selected.clear();
	});

	function commitRename(value: string) {
		if (list && value.trim() && value.trim() !== list.name) {
			list.name = value.trim();
			touchList(list);
		}
		renaming = false;
	}

	function onDelete() {
		if (!list) return;
		surface.deleteList(list.id);
		goto(surface.basePath(type));
	}
</script>

{#if list}
	<!-- The title/actions row, as a snippet: rendered inline in the classic
	     layouts, or handed to the table so it lives inside the page scroller
	     in the "Stats in table header" design. -->
	{#snippet pageHeader()}
		<LeadsHeader {type} {selected} {pageIds} {allIds} divider={!statsInHeader}>
			{#snippet left()}
				{#if list.type === 'people' && enrichmentUi.selectedJobId}
					<!-- Job-filtered view: a breadcrumb back to the unfiltered list. -->
					<JobBreadcrumb {list} {count} />
				{:else}
					{#if surface.id === 'crm'}
						<!-- HubSpot lists keep their fixed grey folder — nothing to pick. -->
						<ListIcon icon={list.icon} color={list.color} class="m-px size-6 rounded-sm" />
					{:else}
						<!-- List icon & color picker -->
						<IconPicker {list} />
					{/if}

					<!-- List name with Rename / Export / Delete -->
					{#if renaming}
						<input
							value={list.name}
							type="text"
							aria-label="List name"
							class="ml-0.5 h-8 w-48 rounded-md border border-border bg-white px-2 text-lg font-medium text-fe-grey-900 shadow-2xs outline-none focus:border-ring focus:ring-3 focus:ring-ring/50"
							{@attach (node) => {
								node.focus();
								node.select();
							}}
							onblur={(event) => commitRename(event.currentTarget.value)}
							onkeydown={(event) => {
								if (event.key === 'Enter') event.currentTarget.blur();
								if (event.key === 'Escape') renaming = false;
							}}
						/>
					{:else}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										variant="ghost"
										size="sm"
										class="pr-1.5 pl-2 text-lg font-medium text-fe-grey-900"
										{...props}
									>
										{list.name}
										<span class="font-normal text-fe-grey-600 tabular-nums">{count}</span>
										<Icon name="keyboard_arrow_down" class="text-[20px] text-fe-grey-700 opacity-50" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="w-54">
								{#if surface.id === 'crm'}
									<!-- HubSpot lists are managed (and renamed/deleted) in HubSpot. -->
									<DropdownMenu.Item>
										<Icon name="custom-hubspot" />
										View in HubSpot
									</DropdownMenu.Item>
								{:else}
									<DropdownMenu.Item>
										<Icon name="add" class="text-fe-grey-600" />
										Import leads
									</DropdownMenu.Item>
									<DropdownMenu.Item>
										<Icon name="search" class="text-fe-grey-600" />
										Find similar {type === 'company' ? 'companies' : 'contacts'}
									</DropdownMenu.Item>
									<DropdownMenu.Separator />
									<DropdownMenu.Item>
										<Icon name="download" class="text-fe-grey-600" />
										Export
									</DropdownMenu.Item>
									<DropdownMenu.Separator />
									<DropdownMenu.Item onclick={() => (renaming = true)}>
										<Icon name="edit" class="text-fe-grey-600" />
										Rename
									</DropdownMenu.Item>
									<DropdownMenu.Item variant="destructive" onclick={onDelete}>
										<Icon name="delete" />
										Delete
									</DropdownMenu.Item>
								{/if}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					{/if}
				{/if}
			{/snippet}
			{#snippet filter()}
				<ColumnFilters
					columns={list.type === 'company' ? COMPANY_COLUMNS : PEOPLE_COLUMNS}
					{filters}
				/>
			{/snippet}
		</LeadsHeader>
	{/snippet}

	<!-- "Stats in table header" design: the enrichment stats sit under the
	     title/actions row, and scroll away with the page. The failed job
	     banner joins the header section, above the cards. -->
	{#snippet pageSubheader()}
		<JobStatusBanner />
		<EnrichmentAnalytics layout="header" />
	{/snippet}

	{#if statsInHeader}
		<!-- Page-scroll design: the header and stats live inside the table's
		     scroller, so the whole view scrolls as one. The header slides back
		     in pinned once the column header row reaches the top. -->
		<PeopleTable
			people={visiblePeople}
			filtered={filtering}
			onClearFilters={clearAllFilters}
			{selected}
			bind:pageIds
			{pageHeader}
			{pageSubheader}
		/>
	{:else}
		{@render pageHeader()}
		{#if list.type === 'company'}
			<CompaniesTable
				companies={visibleCompanies}
				filtered={filtering}
				onClearFilters={clearAllFilters}
				{selected}
				bind:pageIds
			/>
		{:else}
			<JobStatusBanner />
			<PeopleTable
				people={visiblePeople}
				filtered={filtering}
				onClearFilters={clearAllFilters}
				{selected}
				bind:pageIds
			/>
		{/if}
	{/if}
{:else}
	<div class="flex flex-1 flex-col items-center justify-center gap-2">
		<Icon name="folder_off" class="text-[28px] text-fe-grey-500" />
		<p class="text-sm font-medium text-fe-grey-900">This list doesn't exist</p>
		<Button variant="outline" size="sm" href={surface.basePath(type)}>
			Back to {(type === 'company'
				? surface.labels.companies
				: surface.labels.people
			).toLowerCase()}
		</Button>
	</div>
{/if}

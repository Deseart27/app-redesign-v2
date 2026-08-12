<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import type { ListType } from '$lib/data/contacts.svelte';
	import ColumnFilters from './column-filters.svelte';
	import CompaniesTable, { COMPANY_COLUMNS } from './companies-table.svelte';
	import EnrichmentAnalytics from '../../(components)/enrichment-analytics.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import { activeFilters, matchesFilters } from './filters';
	import JobBreadcrumb from './job-breadcrumb.svelte';
	import JobStatusBanner from './job-status-banner.svelte';
	import LeadsHeader from './leads-header.svelte';
	import PeopleTable, { PEOPLE_COLUMNS } from './people-table.svelte';
	import { getSurface } from './surface';

	let { type }: { type: ListType } = $props();

	const surface = getSurface();

	// Column filters stack on top of the job filter — shared session state,
	// so they survive navigating between lists and views.
	const filters = $derived(surface.filters[type]);

	const jobId = $derived(enrichmentUi.selectedJobId);
	const visiblePeople = $derived(
		type === 'people'
			? surface.contacts.filter(
					(c) => (!jobId || c.enrichmentIds.includes(jobId)) && matchesFilters(c, filters)
				)
			: []
	);
	const visibleCompanies = $derived(
		type === 'company' ? surface.companies.filter((c) => matchesFilters(c, filters)) : []
	);
	const count = $derived(type === 'company' ? visibleCompanies.length : visiblePeople.length);

	// A workspace without any record at all (fresh "from scratch" session)
	// gets an onboarding empty state instead of the filtered-to-zero table.
	const noRecords = $derived(
		type === 'company' ? surface.companies.length === 0 : surface.contacts.length === 0
	);

	// Something is narrowing the table — column filters, or the enrichment
	// job filter on people. An empty result then means "no matches".
	const filtering = $derived(
		activeFilters(filters).length > 0 || (type === 'people' && jobId !== null)
	);

	function clearAllFilters() {
		surface.filters[type] = [];
		enrichmentUi.selectedJobId = null;
	}

	// "Stats in table header" designs (with or without the sidebar): on the
	// all-people view the stats only appear once a job filter narrows the
	// table to one enrichment. The header then hands its divider over to
	// the stats strip.
	const statsInHeader = $derived(
		type === 'people' && jobId !== null && prototypeSettings.enrichmentDesign !== 'sidebar'
	);

	// Bulk-action state shared between the header and the table.
	const selected = new SvelteSet<string>();
	let pageIds = $state<string[]>([]);
	const allIds = $derived(
		type === 'company' ? visibleCompanies.map((c) => c.id) : visiblePeople.map((c) => c.id)
	);
</script>

<!-- The title/actions row, as a snippet: rendered inline in the classic
     layouts, or handed to the table so it lives inside the page scroller
     in the "Stats in table header" design. -->
{#snippet pageHeader()}
	<LeadsHeader {type} {selected} {pageIds} {allIds} divider={!statsInHeader}>
		{#snippet left()}
			{#if type === 'people' && jobId}
				<!-- Job-filtered view: a breadcrumb back to the unfiltered table. -->
				<JobBreadcrumb {count} />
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
								{type === 'company' ? surface.labels.companiesTitle : surface.labels.peopleTitle}
								<span class="font-normal text-fe-grey-600 tabular-nums">{count}</span>
								<Icon name="keyboard_arrow_down" class="text-[20px] text-fe-grey-700 opacity-50" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" class="w-54">
						{#if surface.id === 'crm'}
							<!-- CRM records are managed in HubSpot — no importing or exporting here. -->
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
						{/if}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{/if}
		{/snippet}
		{#snippet filter()}
			<ColumnFilters columns={type === 'company' ? COMPANY_COLUMNS : PEOPLE_COLUMNS} {filters} />
		{/snippet}
	</LeadsHeader>
{/snippet}

<!-- "Stats in table header" design: on the all-people view the stats only
     appear once a job filter narrows the table to one enrichment. The failed
     job banner joins the header section, above the cards. -->
{#snippet pageSubheader()}
	<JobStatusBanner />
	<EnrichmentAnalytics layout="header" />
{/snippet}

{#if noRecords}
	{@render pageHeader()}
	<Empty.Root>
		<Empty.Header>
			<!-- <Empty.Media variant="icon">
				<Icon name={type === 'company' ? 'domain' : 'person_search'} />
			</Empty.Media> -->
			<Empty.Title>No {type === 'company' ? 'companies' : 'contacts'} yet</Empty.Title>
			<Empty.Description>
				Find prospects in the FullEnrich database, or import the leads you already have.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<div class="flex items-center gap-2">
				<Button href="/v1/search">Find prospects</Button>
				<Button variant="outline" href="/v1/enrichments?kind=contact-info">Import contacts</Button>
			</div>
		</Empty.Content>
	</Empty.Root>
{:else if type === 'company'}
	{@render pageHeader()}
	<CompaniesTable
		companies={visibleCompanies}
		filtered={filtering}
		onClearFilters={clearAllFilters}
		{selected}
		bind:pageIds
	/>
{:else if statsInHeader}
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
	<JobStatusBanner />
	<PeopleTable
		people={visiblePeople}
		filtered={filtering}
		onClearFilters={clearAllFilters}
		{selected}
		bind:pageIds
	/>
{/if}

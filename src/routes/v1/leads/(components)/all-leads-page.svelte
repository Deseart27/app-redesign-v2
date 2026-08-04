<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, type ListType } from '$lib/data/contacts.svelte';
	import ColumnFilters from './column-filters.svelte';
	import CompaniesTable, { COMPANY_COLUMNS } from './companies-table.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { activeFilters, matchesFilters } from './filters';
	import { filtersUi } from './filters-state.svelte';
	import JobBreadcrumb from './job-breadcrumb.svelte';
	import JobStatusBanner from './job-status-banner.svelte';
	import LeadsHeader from './leads-header.svelte';
	import PeopleTable, { PEOPLE_COLUMNS } from './people-table.svelte';

	let { type }: { type: ListType } = $props();

	// Column filters stack on top of the job filter — shared session state,
	// so they survive navigating between lists and views.
	const filters = $derived(filtersUi[type]);

	const jobId = $derived(enrichmentUi.selectedJobId);
	const visiblePeople = $derived(
		type === 'people'
			? db.contacts.filter(
					(c) => (!jobId || c.enrichmentIds.includes(jobId)) && matchesFilters(c, filters)
				)
			: []
	);
	const visibleCompanies = $derived(
		type === 'company' ? db.companies.filter((c) => matchesFilters(c, filters)) : []
	);
	const count = $derived(type === 'company' ? visibleCompanies.length : visiblePeople.length);

	// A workspace without any record at all (fresh "from scratch" session)
	// gets an onboarding empty state instead of the filtered-to-zero table.
	const noRecords = $derived(
		type === 'company' ? db.companies.length === 0 : db.contacts.length === 0
	);

	// Something is narrowing the table — column filters, or the enrichment
	// job filter on people. An empty result then means "no matches".
	const filtering = $derived(
		activeFilters(filters).length > 0 || (type === 'people' && jobId !== null)
	);

	function clearAllFilters() {
		filtersUi[type] = [];
		enrichmentUi.selectedJobId = null;
	}

	// Bulk-action state shared between the header and the table.
	const selected = new SvelteSet<string>();
	let pageIds = $state<string[]>([]);
	const allIds = $derived(
		type === 'company' ? visibleCompanies.map((c) => c.id) : visiblePeople.map((c) => c.id)
	);
</script>

<LeadsHeader {type} {selected} {pageIds} {allIds}>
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
							class="pr-1.5 pl-2 text-lg font-medium text-grey-900"
							{...props}
						>
							{type === 'company' ? 'Companies' : 'People'}
							<span class="font-normal text-grey-600 tabular-nums">{count}</span>
							<Icon name="keyboard_arrow_down" class="text-[20px] text-grey-700 opacity-50" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-54">
					<DropdownMenu.Item>
						<Icon name="add" class="text-grey-600" />
						Import leads
					</DropdownMenu.Item>
					<DropdownMenu.Item>
						<Icon name="search" class="text-grey-600" />
						Find similar {type === 'company' ? 'companies' : 'people'}
					</DropdownMenu.Item>
					<DropdownMenu.Separator />
					<DropdownMenu.Item>
						<Icon name="download" class="text-grey-600" />
						Export
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}
	{/snippet}
	{#snippet filter()}
		<ColumnFilters columns={type === 'company' ? COMPANY_COLUMNS : PEOPLE_COLUMNS} {filters} />
	{/snippet}
</LeadsHeader>

{#if noRecords}
	<Empty.Root>
		<Empty.Header>
			<!-- <Empty.Media variant="icon">
				<Icon name={type === 'company' ? 'domain' : 'person_search'} />
			</Empty.Media> -->
			<Empty.Title>No {type === 'company' ? 'companies' : 'people'} yet</Empty.Title>
			<Empty.Description>
				Find prospects in the FullEnrich database, or import the leads you already have.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<div class="flex items-center gap-2">
				<Button href="/v1/search">Find prospects</Button>
				<Button variant="outline" href="/v1/enrichments?kind=contact-info">Import people</Button>
			</div>
		</Empty.Content>
	</Empty.Root>
{:else if type === 'company'}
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

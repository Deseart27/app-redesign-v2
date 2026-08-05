<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		addToList,
		db,
		jobLeadsPath,
		leadForSearchPerson,
		listPath,
		saveCompanyLead,
		saveLead,
		startSearchBulkEnrichment,
		type Company,
		type Contact,
		type ContactList
	} from '$lib/data/contacts.svelte';
	import {
		companyLeadInputFor,
		filterCompanies,
		filterPeople,
		filtersForAiQuery,
		leadInputFor,
		searchCompanies,
		searchPeople,
		type SearchCompany,
		type SearchPerson,
		type SearchTab
	} from '$lib/data/search';
	import type { EnrichField } from '../(components)/enrich-fields';
	import { enrichmentUi } from '../(components)/enrichments-state.svelte';
	import CrmPushDialog from '../leads/(components)/crm-push-dialog.svelte';
	import BulkActions from './(components)/bulk-actions.svelte';
	import SearchFiltersSidebar from './(components)/search-filters-sidebar.svelte';
	import SearchHomeCard from './(components)/search-home-card.svelte';
	import SearchResults from './(components)/search-results.svelte';
	import SearchSkeleton from './(components)/search-skeleton.svelte';

	let tab = $state<SearchTab>('people');
	const activeFilters = new SvelteSet<string>();
	const selected = new SvelteSet<string>();

	function onTabChange(next: SearchTab) {
		if (next === tab) return;
		tab = next;
		// Filters from the other tab would silently keep filtering, so reset.
		activeFilters.clear();
		selected.clear();
		pageIndex = 0;
	}

	/** Fake AI search: map the prompt to filters and leave the idle home card. */
	function onAiSearch(query: string) {
		tab = 'people';
		selected.clear();
		pageIndex = 0;
		activeFilters.clear();
		for (const id of filtersForAiQuery(query)) activeFilters.add(id);
	}

	const people = $derived(filterPeople(activeFilters));
	const companies = $derived(filterCompanies(activeFilters));
	const count = $derived(tab === 'people' ? people.length : companies.length);
	const countLabel = $derived.by(() => {
		if (tab === 'people') return count === 1 ? 'person' : 'people';
		return count === 1 ? 'company' : 'companies';
	});

	// With no filter, the page is the app's home: skeleton rows behind the
	// floating "Find & Enrich" card.
	const idle = $derived(activeFilters.size === 0);

	// --- Pagination -------------------------------------------------------
	const ROWS_PER_PAGE_OPTIONS = [25, 50, 100];
	let rowsPerPage = $state(25);
	let pageIndex = $state(0);

	const pageCount = $derived(Math.max(1, Math.ceil(count / rowsPerPage)));
	const currentPage = $derived(Math.min(pageIndex, pageCount - 1));
	const pagePeople = $derived(
		tab === 'people' ? people.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage) : []
	);
	const pageCompanies = $derived(
		tab === 'companies'
			? companies.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage)
			: []
	);

	// Window of up to 5 page buttons centered on the current page.
	const pageNumbers = $derived.by(() => {
		const windowSize = Math.min(5, pageCount);
		const start = Math.max(0, Math.min(currentPage - 2, pageCount - windowSize));
		return Array.from({ length: windowSize }, (_, i) => start + i);
	});

	function goToPage(index: number) {
		pageIndex = Math.max(0, Math.min(index, pageCount - 1));
	}

	function setRowsPerPage(value: number) {
		rowsPerPage = value;
		pageIndex = 0;
	}

	// --- Bulk actions -----------------------------------------------------
	const pageIds = $derived(
		tab === 'people' ? pagePeople.map((p) => p.id) : pageCompanies.map((c) => c.id)
	);
	const allIds = $derived(tab === 'people' ? people.map((p) => p.id) : companies.map((c) => c.id));

	// Selection can outlive filter changes, so ids resolve against the full
	// search database, not just the visible results.
	const personById = new Map(searchPeople.map((person) => [person.id, person]));
	const companyById = new Map(searchCompanies.map((company) => [company.id, company]));

	/** Saves each row as a lead and adds it to the list — used by the bulk
	 * action and the per-row hover action alike. */
	function addRowsToList(ids: string[], list: ContactList) {
		let added = 0;
		for (const id of ids) {
			if (tab === 'people') {
				const person = personById.get(id);
				if (person) {
					addToList(saveLead(leadInputFor(person)), list.id);
					added++;
				}
			} else {
				const company = companyById.get(id);
				if (company) {
					addToList(saveCompanyLead(companyLeadInputFor(company)), list.id);
					added++;
				}
			}
		}
		const entity =
			tab === 'people'
				? added === 1
					? 'person'
					: 'people'
				: added === 1
					? 'company'
					: 'companies';
		toast.success(`Added ${added} ${entity} to “${list.name}”`, {
			action: { label: 'View list', onClick: () => goto(listPath(list)) }
		});
	}

	function bulkAddToList(ids: string[], list: ContactList) {
		addRowsToList(ids, list);
		selected.clear();
	}

	// --- Push to HubSpot ----------------------------------------------------
	let crmRecords = $state<Array<Contact | Company>>([]);

	/**
	 * The CRM dialog works on lead records. Prefer the saved lead when one
	 * exists (it may already carry enriched emails); otherwise build an
	 * ephemeral contact so previewing a push never saves anything.
	 */
	function crmContactFor(person: SearchPerson): Contact {
		const lead = leadForSearchPerson(person.id);
		if (lead) return lead;
		return {
			id: `search-${person.id}`,
			...leadInputFor(person),
			mobileNumber: '',
			workEmail: '',
			personalEmail: '',
			listIds: [],
			enrichmentIds: []
		};
	}

	function crmCompanyFor(company: SearchCompany): Company {
		const saved = db.companies.find(
			(candidate) => candidate.searchCompanyId === company.id || candidate.name === company.name
		);
		if (saved) return saved;
		return { id: `search-${company.id}`, ...companyLeadInputFor(company), listIds: [] };
	}

	function openCrmPush(ids: string[]) {
		if (tab === 'people') {
			crmRecords = ids
				.map((id) => personById.get(id))
				.filter((person) => person !== undefined)
				.map(crmContactFor);
		} else {
			crmRecords = ids
				.map((id) => companyById.get(id))
				.filter((company) => company !== undefined)
				.map(crmCompanyFor);
		}
	}

	function bulkEnrich(ids: string[], fields: EnrichField[], listId?: string) {
		const leads = ids
			.map((id) => personById.get(id))
			.filter((person) => person !== undefined)
			.map(leadInputFor);
		const job = startSearchBulkEnrichment(leads, fields, listId);
		selected.clear();
		toast.success(
			`Enrichment started on ${leads.length} ${leads.length === 1 ? 'person' : 'people'}`,
			{
				action: {
					label: 'View in lists',
					onClick: () => {
						// Land on the people view already filtered by this job.
						enrichmentUi.selectedJobId = job.id;
						goto(jobLeadsPath(job));
					}
				}
			}
		);
	}
</script>

<svelte:head>
	<title>Search — FullEnrich</title>
</svelte:head>

<!-- --page-offset = surrounding chrome, set by the v1 layout per nav design
     (68px navbar: 56px top nav + 12px bottom margin; 24px sidebar). -->
<div
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	<SearchFiltersSidebar {tab} {onTabChange} {activeFilters} />

	<section class="relative flex min-w-0 flex-1 flex-col">
		{#if idle}
			<SearchSkeleton />
			<SearchHomeCard onSearch={onAiSearch} />
		{:else}
			<header class="flex h-14 shrink-0 items-center justify-between border-b border-border px-3">
				<h1 class="px-2 text-lg font-medium text-grey-900">
					{count}
					{countLabel}
				</h1>
				<div class="flex items-center gap-2">
					<Button variant="ghost" size="sm" onclick={() => activeFilters.clear()}>
						<Icon name="filter_list_off" class="text-[16px] text-grey-600" />
						Clear filters
					</Button>
					<div class="h-6 w-px bg-grey-200"></div>
					<BulkActions
						{tab}
						{selected}
						{pageIds}
						{allIds}
						onAddToList={bulkAddToList}
						onEnrich={bulkEnrich}
						onPushToCrm={openCrmPush}
					/>
				</div>
			</header>
			{#key tab}
				<SearchResults
					{tab}
					people={pagePeople}
					companies={pageCompanies}
					{selected}
					onPushToCrm={openCrmPush}
					onAddToList={addRowsToList}
				/>
			{/key}

			<!-- Paginator — same controls as the leads table -->
			<footer class="flex shrink-0 items-center justify-between border-t border-border p-3">
				<div class="flex items-center gap-2">
					<Button
						variant="ghost"
						size="icon-sm"
						disabled={currentPage === 0}
						aria-label="Previous page"
						onclick={() => goToPage(currentPage - 1)}
					>
						<Icon name="arrow_back" class="text-[16px] text-grey-800" />
					</Button>
					{#each pageNumbers as pageNumber (pageNumber)}
						<Button
							variant={pageNumber === currentPage ? 'outline' : 'ghost'}
							size="icon-sm"
							class="font-medium"
							onclick={() => goToPage(pageNumber)}
						>
							{pageNumber + 1}
						</Button>
					{/each}
					<Button
						variant="ghost"
						size="icon-sm"
						disabled={currentPage >= pageCount - 1}
						aria-label="Next page"
						onclick={() => goToPage(currentPage + 1)}
					>
						<Icon name="arrow_forward" class="text-[16px] text-grey-800" />
					</Button>
				</div>

				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button variant="outline" size="sm" class="pr-1.5 font-medium" {...props}>
								Rows per page
								<span class="font-medium text-grey-600">{rowsPerPage}</span>
								<Icon name="expand_more" class="text-[16px] text-grey-800" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="min-w-24">
						{#each ROWS_PER_PAGE_OPTIONS as option (option)}
							<DropdownMenu.Item onclick={() => setRowsPerPage(option)}>
								{option}
								{#if option === rowsPerPage}
									<Icon name="check" class="ml-auto text-grey-600" />
								{/if}
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</footer>
		{/if}
	</section>
</div>

<CrmPushDialog
	records={crmRecords}
	type={tab === 'people' ? 'people' : 'company'}
	onClose={() => (crmRecords = [])}
/>

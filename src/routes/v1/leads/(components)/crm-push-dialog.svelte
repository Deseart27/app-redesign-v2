<script lang="ts">
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Skeleton from '$lib/components/ui/skeleton/skeleton.svelte';
	import * as Tabs from '$lib/components/ui/tabs';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { db, type Company, type Contact, type ListType } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import EditableCell from './editable-cell.svelte';

	/**
	 * Simulated "push to HubSpot" flow: searches the CRM for each record,
	 * then previews the push as a data table — one row per record, one
	 * column per mapped CRM property — showing which fields get filled and
	 * which override an existing CRM value (current → new). Rows can be
	 * unchecked, cells ignored, and pushed values edited before confirming.
	 * One record is just a bulk push of one.
	 *
	 * Pushing contacts actually writes two entity types: the contact itself
	 * and the company it works at ("Account" in HubSpot). Each distinct
	 * company is pushed once no matter how many selected contacts share it,
	 * so companies get their own tab — the single place to review and edit
	 * Account fields — while contact rows only reference their Account.
	 * Unchecking a company keeps the contact→Account association but skips
	 * the Account field writes.
	 *
	 * The dedup scan can also be *unsure* about a match. Those records go
	 * through a manual review step before the preview: the user compares
	 * candidate HubSpot records and either picks the match (update) or
	 * creates a new record. Unresolved records are skipped from the push —
	 * never silently merged or duplicated — and the preview calls them out.
	 */
	let {
		records,
		type,
		onClose
	}: {
		/** The records being pushed — empty keeps the dialog closed. */
		records: Array<Contact | Company>;
		type: ListType;
		onClose: () => void;
	} = $props();

	const count = $derived(records.length);
	const isPeople = $derived(type === 'people');

	function entityLabel(n: number): string {
		if (type === 'company') return n === 1 ? 'company' : 'companies';
		return n === 1 ? 'contact' : 'contacts';
	}
	const companyWord = (n: number) => (n === 1 ? 'company' : 'companies');

	// The prototype's stand-in for the user's HubSpot column mapping.
	// A contact's company data lives on the Account entity, not the contact,
	// so there is no "Company name" contact column — the association chip
	// and the Companies tab carry that instead.
	const CONTACT_FIELDS = [
		{ key: 'workEmail', property: 'Email' },
		{ key: 'personalEmail', property: 'Additional email' },
		{ key: 'mobileNumber', property: 'Phone number' },
		{ key: 'jobTitle', property: 'Job title' },
		{ key: 'location', property: 'City' },
		{ key: 'socialUrl', property: 'LinkedIn URL' }
	];
	const COMPANY_FIELDS = [
		{ key: 'website', property: 'Website URL' },
		{ key: 'socialUrl', property: 'LinkedIn company page' },
		{ key: 'headcount', property: 'Number of employees' },
		{ key: 'industry', property: 'Industry' },
		{ key: 'location', property: 'City' },
		{ key: 'funding', property: 'Total money raised' }
	];

	function fieldValue(record: Contact | Company, key: string): string {
		return (record as unknown as Record<string, string>)[key];
	}

	// --- Companies attached to the pushed contacts --------------------------
	/** Full Account record for an employer name — from the workspace when it
	 * exists, otherwise assembled from what the contacts know about it. */
	function resolveCompany(name: string): Company {
		const existing = db.companies.find((company) => company.name === name);
		if (existing) return existing;
		const source = (records as Contact[]).find((contact) => contact.company === name)!;
		const slug = name
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, '-')
			.replace(/^-|-$/g, '');
		return {
			id: `company-${slug}`,
			name,
			website: `${slug}.com`,
			socialUrl: '',
			headcount: source.companyHeadcount,
			location: source.companyLocation,
			industry: source.companyIndustry,
			funding: source.companyFunding,
			listIds: []
		};
	}

	/** Distinct companies across the pushed contacts — each pushed once. */
	const companies = $derived.by(() => {
		if (!isPeople) return [] as Company[];
		const names = [
			...new Set((records as Contact[]).map((contact) => contact.company).filter(Boolean))
		];
		return names.map(resolveCompany);
	});
	const hasCompanies = $derived(companies.length > 0);

	function companyFor(contact: Contact): Company | undefined {
		return companies.find((company) => company.name === contact.company);
	}

	// --- Tabs ----------------------------------------------------------------
	let activeTab = $state<'contacts' | 'companies'>('contacts');
	const onCompaniesTab = $derived(hasCompanies && activeTab === 'companies');
	/** Whether the rows in view are company/Account entities (either the
	 * Companies tab, or a push of a companies list). */
	const activeIsCompany = $derived(type === 'company' || onCompaniesTab);
	const activeLabel = (n: number) => (activeIsCompany ? companyWord(n) : entityLabel(n));

	// Highlight the company row briefly after jumping from an association chip.
	let highlightedCompanyId = $state<string | null>(null);
	let highlightTimer: ReturnType<typeof setTimeout>;
	function showCompany(id: string) {
		activeTab = 'companies';
		highlightedCompanyId = id;
		clearTimeout(highlightTimer);
		highlightTimer = setTimeout(() => (highlightedCompanyId = null), 2000);
	}

	// Columns where at least one record has a value — blanks never overwrite
	// CRM data, so empty columns aren't part of the push.
	const primaryFields = $derived(
		(isPeople ? CONTACT_FIELDS : COMPANY_FIELDS).filter((field) =>
			records.some((record) => fieldValue(record, field.key))
		)
	);
	const companyTabFields = $derived(
		COMPANY_FIELDS.filter((field) => companies.some((company) => fieldValue(company, field.key)))
	);
	const activeFields = $derived(onCompaniesTab ? companyTabFields : primaryFields);

	// Same layout recipe as the leads data table: 40px checkbox column,
	// sticky name column, fixed-width data columns. Contact rows get an
	// extra column referencing the attached Account.
	const showAssociation = $derived(hasCompanies && activeTab === 'contacts');
	const GRID_TEMPLATE = $derived(
		`40px 200px${showAssociation ? ' 200px' : ''} repeat(${activeFields.length}, 190px) 170px`
	);
	const MIN_WIDTH = $derived(240 + (showAssociation ? 200 : 0) + activeFields.length * 190 + 170);

	/** Deterministic per seed, so the same row always resolves the same way. */
	function hash(seed: string): number {
		let value = 0;
		for (const char of seed) value = (value * 31 + char.charCodeAt(0)) % 100_000;
		return value;
	}

	// The dedup scan has three outcomes: a confident match (update), no match
	// (create), or an ambiguous match the algorithm can't settle on its own —
	// those need the user to review candidate HubSpot records and decide.
	type ScanState = 'exists' | 'ambiguous' | 'new';
	function scanState(record: Contact | Company): ScanState {
		const roll = hash(record.id) % 100;
		if (roll < 58) return 'exists';
		if (roll < 76) return 'ambiguous';
		return 'new';
	}

	/** What the row will do once the user's review decisions are applied. */
	type RowStatus = 'update' | 'create' | 'review';

	/** The user's decision per ambiguous record: a candidate id, or 'create'. */
	const resolutions = new SvelteMap<string, string>();

	function statusOf(record: Contact | Company): RowStatus {
		const state = scanState(record);
		if (state === 'exists') return 'update';
		if (state === 'new') return 'create';
		const resolution = resolutions.get(record.id);
		if (resolution === undefined) return 'review';
		return resolution === 'create' ? 'create' : 'update';
	}

	const matches = $derived(records.map((record) => ({ record, status: statusOf(record) })));
	const companyMatches = $derived(
		companies.map((record) => ({ record, status: statusOf(record) }))
	);
	const activeMatches = $derived(onCompaniesTab ? companyMatches : matches);

	/** Whether the CRM already has a value for this field — only then is the
	 * push an override; existing records can still have blanks to fill. */
	function crmHasValue(record: Contact | Company, exists: boolean, key: string): boolean {
		return exists && hash(`${record.id}|${key}|crm`) % 100 < 55;
	}

	// --- Fake "current value in HubSpot" for override cells ----------------
	const CRM_POOLS: Record<string, string[]> = {
		jobTitle: [
			'Account Executive',
			'Sales Manager',
			'Marketing Lead',
			'Business Analyst',
			'Operations Manager'
		],
		headcount: ['1-10', '11-50', '51-200', '201-500', '1000+'],
		industry: ['Software', 'Consulting', 'Financial Services', 'Retail', 'Manufacturing'],
		location: ['New York, NY', 'Austin, TX', 'London, UK', 'Toronto, Canada', 'Berlin, Germany'],
		funding: ['$1M', '$5M', '$12M', '$40M', '$120M']
	};
	const WORK_DOMAINS = ['acmegroup.io', 'northwind.co', 'globex.com', 'initech.net'];
	const FREE_DOMAINS = ['gmail.com', 'outlook.com', 'yahoo.com', 'proton.me'];

	function crmCurrentValue(record: Contact | Company, key: string): string {
		const seed = hash(`${record.id}|${key}|crm-value`);
		const value = fieldValue(record, key);
		if (key === 'workEmail' || key === 'personalEmail') {
			const domains = key === 'workEmail' ? WORK_DOMAINS : FREE_DOMAINS;
			return `${value.split('@')[0]}@${domains[seed % domains.length]}`;
		}
		if (key === 'mobileNumber') return value.slice(0, -2) + String((seed % 90) + 10);
		if (key === 'website') return `www.${value.replace(/^www\./, '')}`;
		// An outdated profile URL: same slug with a numeric suffix.
		if (key === 'socialUrl') return `${value.replace(/\/$/, '')}-${(seed % 90) + 10}`;
		const pool = CRM_POOLS[key];
		return pool ? pool[seed % pool.length] : value;
	}

	// --- Manual review of ambiguous matches ----------------------------------
	/** A HubSpot record the dedup scan thinks *might* be the same entity. */
	interface CrmCandidate {
		id: string;
		name: string;
		/** The identifying field: email for contacts, website for companies. */
		detail: string;
		secondary: string;
		/** Why the algorithm flagged it instead of matching outright. */
		reason: string;
	}

	function contactCandidates(contact: Contact): CrmCandidate[] {
		const seed = hash(`${contact.id}|candidates`);
		const [first, ...rest] = contact.name.split(' ');
		const last = rest.join(' ') || first;
		const email = contact.workEmail || contact.personalEmail;
		const localPart = email
			? email.split('@')[0]
			: `${first}.${last}`.toLowerCase().replace(/\s+/g, '');
		const candidates: CrmCandidate[] = [
			{
				id: `${contact.id}|match-1`,
				name: contact.name,
				detail: `${localPart}@${WORK_DOMAINS[seed % WORK_DOMAINS.length]}`,
				secondary: [CRM_POOLS.jobTitle[seed % CRM_POOLS.jobTitle.length], contact.company]
					.filter(Boolean)
					.join(' · '),
				reason: 'Same name, different email'
			},
			{
				id: `${contact.id}|match-2`,
				name: `${first.charAt(0)}. ${last}`,
				detail: 'No email on record',
				secondary: [contact.jobTitle, contact.company].filter(Boolean).join(' · '),
				reason: contact.company ? `Similar name at ${contact.company}` : 'Similar name'
			}
		];
		if (seed % 2 === 1) {
			candidates.push({
				id: `${contact.id}|match-3`,
				name: contact.name,
				detail: `${first.toLowerCase()}${(seed % 90) + 10}@${FREE_DOMAINS[seed % FREE_DOMAINS.length]}`,
				secondary: CRM_POOLS.location[seed % CRM_POOLS.location.length],
				reason: 'Same name, personal email only'
			});
		}
		return candidates;
	}

	function companyCandidates(company: Company): CrmCandidate[] {
		const seed = hash(`${company.id}|candidates`);
		const slug = (company.website || company.name)
			.toLowerCase()
			.replace(/^www\./, '')
			.split('.')[0]
			.replace(/[^a-z0-9]+/g, '');
		const tlds = ['io', 'net', 'org'];
		const suffixes = ['Inc', 'Group', 'Ltd'];
		return [
			{
				id: `${company.id}|match-1`,
				name: company.name,
				detail: `${slug}.${tlds[seed % tlds.length]}`,
				secondary: CRM_POOLS.location[seed % CRM_POOLS.location.length],
				reason: 'Same name, different website'
			},
			{
				id: `${company.id}|match-2`,
				name: `${company.name} ${suffixes[seed % suffixes.length]}`,
				detail: 'No website on record',
				secondary: company.location,
				reason: company.location ? `Similar name in ${company.location}` : 'Similar name'
			}
		];
	}

	type ReviewKind = 'contact' | 'company';

	/** Every ambiguous record across both tabs, in review-step order. */
	const reviewItems = $derived.by(() => {
		const primaryKind: ReviewKind = isPeople ? 'contact' : 'company';
		return [
			...records
				.filter((record) => scanState(record) === 'ambiguous')
				.map((record) => ({ record, kind: primaryKind })),
			...companies
				.filter((record) => scanState(record) === 'ambiguous')
				.map((record) => ({ record, kind: 'company' as ReviewKind }))
		];
	});
	const reviewCount = $derived(reviewItems.length);
	const unresolvedCount = $derived(
		reviewItems.filter(({ record }) => !resolutions.has(record.id)).length
	);

	function candidatesFor(record: Contact | Company, kind: ReviewKind): CrmCandidate[] {
		return kind === 'contact'
			? contactCandidates(record as Contact)
			: companyCandidates(record as Company);
	}

	/** One-line summary of the FullEnrich record on its review card. */
	function reviewSummary(record: Contact | Company, kind: ReviewKind): string {
		if (kind === 'contact') {
			const contact = record as Contact;
			const role = [contact.jobTitle, contact.company].filter(Boolean).join(' at ');
			return [contact.workEmail || contact.personalEmail, role].filter(Boolean).join(' · ');
		}
		const company = record as Company;
		return [company.website, company.location].filter(Boolean).join(' · ');
	}

	/** Pick a candidate or 'create' — re-clicking the choice clears it. */
	function resolve(recordId: string, choice: string) {
		if (resolutions.get(recordId) === choice) resolutions.delete(recordId);
		else resolutions.set(recordId, choice);
	}

	// --- Per-row, per-column and per-cell opt-outs, plus edited push values --
	// Shared across both tabs — contact and company ids and field keys never
	// collide.
	const excludedRows = new SvelteSet<string>();
	const skippedColumns = new SvelteSet<string>();
	const skippedCells = new SvelteSet<string>();
	const edits = new SvelteMap<string, string>();

	const cellKey = (record: Contact | Company, key: string) => `${record.id}|${key}`;

	function toggleColumn(key: string, included: boolean) {
		if (included) skippedColumns.delete(key);
		else skippedColumns.add(key);
	}

	// --- HubSpot owner & list assignment ------------------------------------
	// Prototype stand-ins for the workspace's HubSpot users and static lists.
	const HUBSPOT_OWNERS = ['Sarah Kim', 'Marc Dubois', 'Emma Laurent', 'Tom Becker', 'Julia Moreau'];

	/** The owner already set in HubSpot for an existing record — shown on
	 * "Update" rows but never overwritten. */
	function crmOwner(record: Contact | Company): string {
		return HUBSPOT_OWNERS[hash(`${record.id}|owner`) % HUBSPOT_OWNERS.length];
	}
	// Mutable so "create a new list" can add to the workspace's lists.
	const hubspotLists = $state({
		contact: [
			'Q3 Outbound',
			'Enriched leads',
			'Warm prospects',
			'Newsletter subscribers',
			'Event follow-ups'
		],
		company: ['Target accounts', 'Mid-market', 'Enterprise pipeline', 'Partners', 'EMEA accounts']
	});

	// Owners only apply to newly created records — updates keep the owner
	// already set in HubSpot, so "Update" rows are untouched.
	let contactOwner = $state<string | null>(null);
	let companyOwner = $state<string | null>(null);
	/** Per-row overrides of the default owner — an explicit null is "no owner". */
	const rowOwners = new SvelteMap<string, string | null>();
	const contactListsSelected = new SvelteSet<string>();
	const companyListsSelected = new SvelteSet<string>();

	const activeOwner = $derived(activeIsCompany ? companyOwner : contactOwner);
	const activeListPool = $derived(activeIsCompany ? hubspotLists.company : hubspotLists.contact);
	const activeListsSelected = $derived(
		activeIsCompany ? companyListsSelected : contactListsSelected
	);

	function setActiveOwner(owner: string | null) {
		if (activeIsCompany) companyOwner = owner;
		else contactOwner = owner;
	}

	function toggleList(list: string, selected: boolean) {
		if (selected) activeListsSelected.add(list);
		else activeListsSelected.delete(list);
	}

	// Search inside the owner / list dropdowns — only one menu is open at a
	// time, so a single query per kind is enough; cleared on open.
	let ownerSearch = $state('');
	let listSearch = $state('');

	const filteredOwners = $derived(
		HUBSPOT_OWNERS.filter((owner) => owner.toLowerCase().includes(ownerSearch.trim().toLowerCase()))
	);
	const filteredLists = $derived(
		activeListPool.filter((list) => list.toLowerCase().includes(listSearch.trim().toLowerCase()))
	);

	const newListName = $derived(listSearch.trim());
	const canCreateList = $derived(
		newListName !== '' &&
			!activeListPool.some((list) => list.toLowerCase() === newListName.toLowerCase())
	);

	/** Adds the typed name to the workspace's lists and selects it. */
	function createHubspotList() {
		if (!canCreateList) return;
		const name = newListName;
		activeListPool.push(name);
		activeListsSelected.add(name);
		listSearch = '';
		toast.success(`Created HubSpot list “${name}”`);
	}

	/** The value that will actually be pushed — edits win over the record. */
	function pushValue(record: Contact | Company, key: string): string {
		return edits.get(cellKey(record, key)) ?? fieldValue(record, key);
	}

	function commitEdit(record: Contact | Company, key: string, next: string) {
		if (next.trim() === '') {
			// Clearing a value means "don't push this field" — keep it undoable.
			edits.delete(cellKey(record, key));
			skippedCells.add(cellKey(record, key));
		} else {
			edits.set(cellKey(record, key), next);
		}
	}

	const includedMatches = $derived(
		matches.filter(({ record, status }) => status !== 'review' && !excludedRows.has(record.id))
	);
	const pushCount = $derived(includedMatches.length);

	const includedCompanyMatches = $derived(
		companyMatches.filter(
			({ record, status }) => status !== 'review' && !excludedRows.has(record.id)
		)
	);
	const companyPushCount = $derived(includedCompanyMatches.length);

	const activeRecords = $derived(onCompaniesTab ? companies : records);
	// Unresolved reviews are always skipped, so the checkboxes ignore them.
	const includableRecords = $derived(
		activeRecords.filter((record) => statusOf(record) !== 'review')
	);
	const allIncluded = $derived(
		includableRecords.length > 0 &&
			includableRecords.every((record) => !excludedRows.has(record.id))
	);
	const someIncluded = $derived(includableRecords.some((record) => !excludedRows.has(record.id)));

	function toggleAll() {
		if (allIncluded) {
			for (const record of includableRecords) excludedRows.add(record.id);
		} else {
			for (const record of includableRecords) excludedRows.delete(record.id);
		}
	}

	function toggleRow(id: string, included: boolean) {
		if (included) excludedRows.delete(id);
		else excludedRows.add(id);
	}

	const pushLabel = $derived.by(() => {
		const primary = `${pushCount} ${entityLabel(pushCount)}`;
		if (!hasCompanies || companyPushCount === 0) return `Push ${primary}`;
		const secondary = `${companyPushCount} ${companyWord(companyPushCount)}`;
		return pushCount === 0 ? `Push ${secondary}` : `Push ${primary} · ${secondary}`;
	});

	// --- Simulated CRM search ----------------------------------------------
	let searching = $state(true);
	/** 'review' is the manual-review step; 'preview' the push table. */
	let step = $state<'review' | 'preview'>('preview');

	$effect(() => {
		if (records.length === 0) return;
		// New push, clean slate: previous opt-outs and edits don't carry over.
		searching = true;
		step = 'preview';
		activeTab = 'contacts';
		highlightedCompanyId = null;
		excludedRows.clear();
		skippedColumns.clear();
		skippedCells.clear();
		edits.clear();
		resolutions.clear();
		contactOwner = null;
		companyOwner = null;
		rowOwners.clear();
		contactListsSelected.clear();
		companyListsSelected.clear();
		const timer = setTimeout(() => {
			searching = false;
			// Ambiguous matches surface as a review step before the preview.
			if (reviewCount > 0) step = 'review';
		}, 1400);
		return () => clearTimeout(timer);
	});

	function push() {
		const pushed =
			hasCompanies && companyPushCount > 0
				? `${pushCount} ${entityLabel(pushCount)} and ${companyPushCount} ${companyWord(companyPushCount)}`
				: `${pushCount} ${entityLabel(pushCount)}`;
		toast.success(`Pushed ${pushed} to HubSpot`);
		if (unresolvedCount > 0) {
			toast.info(
				`${unresolvedCount} possible duplicate${unresolvedCount > 1 ? 's were' : ' was'} skipped`
			);
		}
		onClose();
	}
</script>

{#snippet ownerMenuItems(current: string | null, onSelect: (owner: string | null) => void)}
	<div class="relative p-1 pt-0.5">
		<Icon
			name="search"
			class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px] text-fe-grey-600 opacity-70"
		/>
		<input
			bind:value={ownerSearch}
			type="text"
			placeholder="Owner name..."
			aria-label="Search owners"
			class="h-7 w-full rounded-md border border-border bg-white pr-2 pl-7 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
			onkeydown={(event) => event.stopPropagation()}
		/>
	</div>
	<div class="max-h-60 overflow-y-auto">
		{#if filteredOwners.length === 0}
			<p class="px-2 py-3 text-center text-sm text-fe-grey-600">No owners found.</p>
		{/if}
		<DropdownMenu.RadioGroup
			value={current ?? ''}
			onValueChange={(next) => onSelect(next === '' ? null : next)}
		>
			{#if ownerSearch.trim() === ''}
				<DropdownMenu.RadioItem value="">No owner</DropdownMenu.RadioItem>
			{/if}
			{#each filteredOwners as candidate (candidate)}
				<DropdownMenu.RadioItem value={candidate}>{candidate}</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</div>
{/snippet}

<Dialog.Root
	open={count > 0}
	onOpenChange={(open) => {
		if (!open) onClose();
	}}
>
	<Dialog.Content class="sm:max-w-6xl">
		<Dialog.Header>
			<Dialog.Title class="flex items-center gap-2">
				<Icon name="custom-hubspot" class="size-5" />
				Push to HubSpot
			</Dialog.Title>
			<Dialog.Description>
				{#if searching}
					Scanning your CRM for duplicates...
				{:else if step === 'review'}
					{reviewCount} record{reviewCount > 1 ? 's' : ''} may already exist in HubSpot — pick the
					matching record, or create a new one. Unresolved records are skipped from the push.
				{:else if hasCompanies}
					{count} contact{count > 1 ? 's' : ''} and {companies.length} compan{companies.length > 1
						? 'ies'
						: 'y'}
					{companies.length > 1 ? 'are' : 'is'} ready to be pushed.
				{:else}
					{count} contact{count > 1 ? 's' : ''} {count > 1 ? 'are' : 'is'} ready to be pushed.
				{/if}
			</Dialog.Description>
		</Dialog.Header>

		{#if step === 'review'}
			<div class="max-h-[60vh] space-y-3 overflow-y-auto">
				{#each reviewItems as { record, kind } (record.id)}
					{@const candidates = candidatesFor(record, kind)}
					{@const resolution = resolutions.get(record.id)}
					<div class="overflow-hidden rounded-lg border border-border">
						<div class="flex items-center gap-2 border-b border-border bg-fe-grey-50 px-3 py-2">
							<Icon
								name={kind === 'contact' ? 'person' : 'domain'}
								class="text-base text-fe-grey-600"
							/>
							<span class="shrink-0 text-sm font-medium text-fe-grey-900">{record.name}</span>
							<span class="truncate text-sm text-fe-grey-600">{reviewSummary(record, kind)}</span>
							{#if resolution === undefined}
								<Badge
									variant="yellow"
									size="sm"
									class="ml-auto shrink-0"
									title="No decision yet — this record will be skipped from the push"
								>
									Needs review
								</Badge>
							{:else if resolution === 'create'}
								<Badge variant="green" size="sm" class="ml-auto shrink-0">Will be created</Badge>
							{:else}
								<Badge variant="blue" size="sm" class="ml-auto shrink-0">
									Will update a record
								</Badge>
							{/if}
						</div>
						<div class="space-y-1 p-2">
							{#each candidates as candidate (candidate.id)}
								{@const selected = resolution === candidate.id}
								<button
									type="button"
									class={cn(
										'flex w-full items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-colors',
										selected ? 'border-ring bg-fe-brand-50' : 'border-transparent hover:bg-fe-grey-50'
									)}
									aria-pressed={selected}
									onclick={() => resolve(record.id, candidate.id)}
								>
									<Icon
										name={selected ? 'radio_button_checked' : 'radio_button_unchecked'}
										class={cn('text-base', selected ? 'text-primary' : 'text-fe-grey-400')}
									/>
									<span class="min-w-0 flex-1">
										<span class="flex items-baseline gap-2">
											<span class="truncate text-sm font-medium text-fe-grey-900">
												{candidate.name}
											</span>
											<span class="truncate text-sm text-fe-grey-600">{candidate.detail}</span>
										</span>
										{#if candidate.secondary}
											<span class="block truncate text-xs text-fe-grey-600">
												{candidate.secondary}
											</span>
										{/if}
									</span>
									<Badge variant="muted" size="sm" class="shrink-0">{candidate.reason}</Badge>
								</button>
							{/each}
							<button
								type="button"
								class={cn(
									'flex w-full items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-colors',
									resolution === 'create'
										? 'border-ring bg-fe-brand-50'
										: 'border-transparent hover:bg-fe-grey-50'
								)}
								aria-pressed={resolution === 'create'}
								onclick={() => resolve(record.id, 'create')}
							>
								<Icon
									name={resolution === 'create'
										? 'radio_button_checked'
										: 'radio_button_unchecked'}
									class={cn('text-base', resolution === 'create' ? 'text-primary' : 'text-fe-grey-400')}
								/>
								<span class="text-sm text-fe-grey-900">
									None of these — create a new {kind} in HubSpot
								</span>
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}

		{#if step === 'preview' && (hasCompanies || activeFields.length > 0)}
			<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				{#if hasCompanies}
					<Tabs.Root
						value={activeTab}
						onValueChange={(value) => (activeTab = value as 'contacts' | 'companies')}
					>
						<Tabs.List>
							<Tabs.Trigger value="contacts">
								<Icon name="person" class="text-base" />
								{records.length > 1 ? 'Contacts' : 'Contact'}
								<span class="text-sm text-fe-grey-600">{records.length}</span>
							</Tabs.Trigger>
							<Tabs.Trigger value="companies">
								<Icon name="domain" class="text-base" />
								{companies.length > 1 ? 'Companies' : 'Company'}
								<span class="text-sm text-fe-grey-600">{companies.length}</span>
							</Tabs.Trigger>
						</Tabs.List>
					</Tabs.Root>
				{:else}
					<div></div>
				{/if}
				<div class="flex flex-wrap items-center gap-2">
					{#if !searching && reviewCount > 0}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<Button {...props} variant="outline" size="sm" onclick={() => (step = 'review')}>
										<Icon
											name="rule"
											class={cn(
												'text-base',
												unresolvedCount > 0 ? 'text-yellow-600' : 'text-fe-grey-600'
											)}
										/>
										{unresolvedCount > 0
											? `${unresolvedCount} to review`
											: 'Review duplicates'}
									</Button>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content side="top">
								{unresolvedCount > 0
									? 'Possible duplicates awaiting a decision — unresolved records are skipped'
									: 'Revisit your duplicate decisions'}
							</Tooltip.Content>
						</Tooltip.Root>
					{/if}
					<DropdownMenu.Root
						onOpenChange={(open) => {
							if (open) ownerSearch = '';
						}}
					>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props: tooltipProps })}
									<DropdownMenu.Trigger {...tooltipProps}>
										{#snippet child({ props })}
											<Button {...props} variant="outline" size="sm">
												<Icon name="person" class="text-base text-fe-grey-600" />
												{activeOwner ?? 'Assign owner'}
												<Icon name="expand_more" class="text-base opacity-60" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content side="top">
								Owner for newly created {activeLabel(2)} — existing owners are kept
							</Tooltip.Content>
						</Tooltip.Root>
						<DropdownMenu.Content align="end" class="w-56">
							{@render ownerMenuItems(activeOwner, setActiveOwner)}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
					<DropdownMenu.Root
						onOpenChange={(open) => {
							if (open) listSearch = '';
						}}
					>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props: tooltipProps })}
									<DropdownMenu.Trigger {...tooltipProps}>
										{#snippet child({ props })}
											<Button {...props} variant="outline" size="sm">
												<Icon name="playlist_add" class="text-base text-fe-grey-600" />
												{activeListsSelected.size > 0
													? `${activeListsSelected.size} ${activeListsSelected.size === 1 ? 'list' : 'lists'}`
													: 'Add to lists'}
												<Icon name="expand_more" class="text-base opacity-60" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content side="top">
								Add all pushed {activeLabel(2)} to HubSpot lists
							</Tooltip.Content>
						</Tooltip.Root>
						<DropdownMenu.Content align="end" class="w-64">
							<div class="relative p-1 pt-0.5">
								<Icon
									name="search"
									class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[14px] text-fe-grey-600 opacity-70"
								/>
								<input
									bind:value={listSearch}
									type="text"
									placeholder="Search or create..."
									aria-label="Search HubSpot lists"
									class="h-7 w-full rounded-md border border-border bg-white pr-2 pl-7 text-sm outline-none placeholder:text-fe-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
									onkeydown={(event) => event.stopPropagation()}
								/>
							</div>
							<div class="max-h-60 overflow-y-auto">
								{#if filteredLists.length === 0 && !canCreateList}
									<p class="px-2 py-3 text-center text-sm text-fe-grey-600">No lists found.</p>
								{/if}
								{#each filteredLists as list (list)}
									<DropdownMenu.CheckboxItem
										checked={activeListsSelected.has(list)}
										closeOnSelect={false}
										onCheckedChange={(checked) => toggleList(list, checked === true)}
									>
										{list}
									</DropdownMenu.CheckboxItem>
								{/each}
							</div>
							{#if canCreateList}
								<DropdownMenu.Separator />
								<DropdownMenu.Item closeOnSelect={false} onclick={createHubspotList}>
									<Icon name="add" class="text-base text-fe-grey-600" />
									Create list “{newListName}”
								</DropdownMenu.Item>
							{/if}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
			</div>
		{/if}

		{#if step === 'preview' && activeFields.length > 0}
			<div class="max-h-[60vh] overflow-auto rounded-lg border border-border">
				<div
					class="grid"
					style:grid-template-columns={GRID_TEMPLATE}
					style:min-width={`${MIN_WIDTH}px`}
				>
					<!-- Header row -->
					<div
						class="sticky top-0 left-0 z-30 flex h-10 items-center justify-center border-r border-b border-border bg-fe-grey-50"
					>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<Checkbox
										{...props}
										class="size-3.5 bg-white"
										checked={allIncluded}
										indeterminate={someIncluded && !allIncluded}
										onCheckedChange={toggleAll}
										aria-label={`Push all ${activeLabel(activeRecords.length)}`}
									/>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content side="top">
								{allIncluded ? 'Exclude all from the push' : 'Include all in the push'}
							</Tooltip.Content>
						</Tooltip.Root>
					</div>
					<div
						class="sticky top-0 left-10 z-30 flex h-10 items-center border-r border-b border-border bg-fe-grey-50 px-3"
					>
						<span class="truncate text-sm text-fe-grey-700">Name</span>
					</div>
					{#if showAssociation}
						<div
							class="sticky top-0 z-20 flex h-10 items-center border-r border-b border-border bg-fe-grey-50 px-3"
						>
							<span class="truncate text-sm text-fe-grey-700">Company · Account</span>
						</div>
					{/if}
					{#each activeFields as field (field.key)}
						{@const columnSkipped = skippedColumns.has(field.key)}
						<div
							class="sticky top-0 z-20 flex h-10 items-center gap-2 border-r border-b border-border bg-fe-grey-50 px-3"
						>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Checkbox
											{...props}
											class="size-3.5 bg-white"
											checked={!columnSkipped}
											onCheckedChange={(checked) => toggleColumn(field.key, checked === true)}
											aria-label={`Push ${field.property} for all ${activeLabel(activeRecords.length)}`}
										/>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content side="top">
									{columnSkipped
										? `Push ${field.property} again`
										: `Don't push ${field.property} for any ${activeLabel(activeRecords.length)}`}
								</Tooltip.Content>
							</Tooltip.Root>
							<span
								class={cn(
									'truncate text-sm',
									columnSkipped ? 'text-fe-grey-400 line-through' : 'text-fe-grey-700'
								)}
							>
								{field.property}
							</span>
						</div>
					{/each}
					<div
						class="sticky top-0 z-20 flex h-10 items-center border-r border-b border-border bg-fe-grey-50 px-3"
					>
						<span
							class="truncate text-sm text-fe-grey-700"
							title="Assigned to newly created records only — existing owners are kept"
						>
							Owner
						</span>
					</div>

					<!-- Data rows -->
					{#each activeMatches as { record, status } (record.id)}
						{@const excluded = excludedRows.has(record.id)}
						{@const exists = status === 'update'}
						{@const needsReview = status === 'review'}
						{@const reviewed = scanState(record) === 'ambiguous' && !needsReview}
						{@const rowBg =
							highlightedCompanyId === record.id
								? 'bg-fe-brand-50'
								: 'bg-white group-hover/row:bg-fe-grey-50'}
						<div class="group/row contents">
							<div
								class={cn(
									'sticky left-0 z-10 flex h-10 items-center justify-center border-r border-b border-border transition-colors',
									rowBg
								)}
							>
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<Checkbox
												{...props}
												class="size-3.5"
												checked={!excluded && !needsReview}
												disabled={needsReview}
												onCheckedChange={(checked) => toggleRow(record.id, checked === true)}
												aria-label={`Push ${record.name}`}
											/>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content side="top">
										{#if needsReview}
											Possible duplicate — resolve the review to include it in the push
										{:else if onCompaniesTab}
											{excluded
												? `Push ${record.name}'s fields again`
												: `Don't push ${record.name}'s fields — contacts stay attached`}
										{:else}
											{excluded
												? `Include ${record.name} in the push`
												: `Don't push ${record.name}`}
										{/if}
									</Tooltip.Content>
								</Tooltip.Root>
							</div>
							<div
								class={cn(
									'sticky left-10 z-10 flex h-10 items-center gap-2 border-r border-b border-border px-3 transition-colors',
									rowBg
								)}
							>
								<span
									class={cn(
										'min-w-0 flex-1 truncate text-sm font-medium text-fe-grey-900',
										excluded && 'opacity-50'
									)}
								>
									{record.name}
								</span>
								{#if searching}
									<Skeleton class="h-4 w-12 shrink-0 rounded-sm" />
								{:else if needsReview}
									<button
										type="button"
										class="shrink-0 cursor-pointer"
										title="May already exist in HubSpot — click to review; skipped from the push until resolved"
										onclick={() => (step = 'review')}
									>
										<Badge variant="yellow" size="sm" class="cursor-pointer">Needs review</Badge>
									</button>
								{:else if onCompaniesTab && excluded}
									<Badge
										variant="muted"
										size="sm"
										title="Fields won't be pushed — contacts are still attached to this Account"
									>
										Association only
									</Badge>
								{:else if exists}
									<Badge
										variant="blue"
										size="sm"
										class={cn(excluded && 'opacity-50')}
										title={reviewed
											? 'You matched this to an existing HubSpot record during review — it will be updated'
											: activeIsCompany
												? 'Already in HubSpot — this Account will be updated'
												: 'Already in HubSpot — this record will be updated'}
									>
										Update
									</Badge>
								{:else}
									<Badge
										variant="green"
										size="sm"
										class={cn(excluded && 'opacity-50')}
										title={reviewed
											? 'You chose to create a new record during review'
											: activeIsCompany
												? 'Not in HubSpot yet — created and attached automatically per your HubSpot auto-create setting'
												: 'Not in HubSpot yet — a new record will be created'}
									>
										Create
									</Badge>
								{/if}
							</div>
							{#if showAssociation}
								{@const company = companyFor(record as Contact)}
								<div
									class={cn(
										'flex h-10 min-w-0 items-center border-r border-b border-border px-2 transition-colors',
										rowBg
									)}
								>
									{#if !company}
										<span class="px-1 text-sm text-fe-grey-400">—</span>
									{:else if searching}
										<Skeleton class="ml-1 h-3.5 w-24" />
									{:else}
										{@const companyStatus = statusOf(company)}
										{@const companyExcluded = excludedRows.has(company.id)}
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<button
														{...props}
														type="button"
														class="flex min-w-0 items-center gap-1.5 rounded-sm px-1.5 py-1 hover:bg-fe-grey-100"
														onclick={() => showCompany(company.id)}
													>
														<span
															class={cn(
																'truncate text-sm',
																companyExcluded || companyStatus === 'review'
																	? 'text-fe-grey-400'
																	: 'text-fe-grey-900'
															)}
														>
															{company.name}
														</span>
														<Icon name="north_east" class="shrink-0 text-[12px] text-fe-grey-400" />
													</button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content side="top">
												{companyStatus === 'review'
													? `${company.name} may already exist in HubSpot — review pending, its fields are skipped`
													: companyExcluded
														? `${company.name}'s fields won't be pushed — ${record.name} stays attached to the Account`
														: companyStatus === 'update'
															? `${company.name} is already in HubSpot — the Account will be updated`
															: `${company.name} will be created as a new Account and attached`}
												· View in Companies tab
											</Tooltip.Content>
										</Tooltip.Root>
									{/if}
								</div>
							{/if}
							{#each activeFields as field (field.key)}
								{@const value = pushValue(record, field.key)}
								{@const columnSkipped = skippedColumns.has(field.key)}
								{@const ignored = columnSkipped || skippedCells.has(cellKey(record, field.key))}
								{#snippet ignoreButton()}
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="icon-xs"
													class="ml-auto size-5 shrink-0 opacity-0 group-hover/cell:opacity-100"
													aria-label={`Don't push ${field.property} for ${record.name}`}
													onclick={() => skippedCells.add(cellKey(record, field.key))}
												>
													<Icon name="block" class="text-[14px] text-fe-grey-500" />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content side="top">Don't push this field</Tooltip.Content>
									</Tooltip.Root>
								{/snippet}
								{#snippet cellDisplay()}
									{#if crmHasValue(record, exists, field.key)}
										{@const oldValue = crmCurrentValue(record, field.key)}
										<span
											class="flex min-w-0 flex-1 items-center gap-1"
											title={`Overrides the value in HubSpot: ${oldValue} → ${value}. Double-click to edit.`}
										>
											<span class="min-w-0 truncate text-sm text-fe-grey-600">{oldValue}</span>
											<Icon name="arrow_forward" class="shrink-0 text-[14px] text-fe-grey-400" />
											<span class="min-w-0 truncate text-sm text-foreground">{value}</span>
										</span>
									{:else}
										<span
											class="flex min-w-0 flex-1 items-center"
											title={`Fills an empty field in HubSpot: ${value}. Double-click to edit.`}
										>
											<span class="truncate text-sm text-foreground">{value}</span>
										</span>
									{/if}
									{@render ignoreButton()}
								{/snippet}
								{#if searching}
									<div
										class={cn(
											'flex h-10 items-center border-r border-b border-border px-3 transition-colors',
											rowBg
										)}
									>
										{#if fieldValue(record, field.key)}
											<Skeleton class="h-3.5 w-24" />
										{:else}
											<span class="text-sm text-fe-grey-500 italic">Empty</span>
										{/if}
									</div>
								{:else if !value}
									<div
										class={cn(
											'flex h-10 items-center border-r border-b border-border px-3 transition-colors',
											rowBg
										)}
									>
										<span class="text-sm text-fe-grey-500 italic">Empty</span>
									</div>
								{:else if needsReview}
									<div
										class={cn(
											'flex h-10 items-center border-r border-b border-border px-3 transition-colors',
											rowBg
										)}
										title="Skipped until the possible duplicate is reviewed"
									>
										<span class="truncate text-sm text-fe-grey-400">{value}</span>
									</div>
								{:else if ignored || excluded}
									<div
										class={cn(
											'group/cell flex h-10 items-center gap-1.5 border-r border-b border-border px-3 transition-colors',
											rowBg
										)}
									>
										<span class="truncate text-sm text-fe-grey-400 line-through">
											{fieldValue(record, field.key)}
										</span>
										{#if ignored && !excluded && !columnSkipped}
											<Tooltip.Root>
												<Tooltip.Trigger>
													{#snippet child({ props })}
														<Button
															{...props}
															variant="ghost"
															size="icon-xs"
															class="ml-auto size-5 shrink-0 opacity-0 group-hover/cell:opacity-100"
															aria-label={`Push ${field.property} for ${record.name} again`}
															onclick={() => skippedCells.delete(cellKey(record, field.key))}
														>
															<Icon name="undo" class="text-[14px] text-fe-grey-500" />
														</Button>
													{/snippet}
												</Tooltip.Trigger>
												<Tooltip.Content side="top">Push this field again</Tooltip.Content>
											</Tooltip.Root>
										{/if}
									</div>
								{:else}
									<EditableCell
										{value}
										label={field.property}
										oncommit={(next) => commitEdit(record, field.key, next)}
										display={cellDisplay}
										class={cn('group/cell transition-colors', rowBg)}
									/>
								{/if}
							{/each}
							<div
								class={cn(
									'flex h-10 min-w-0 items-center border-r border-b border-border px-2 transition-colors',
									rowBg
								)}
							>
								{#if searching}
									<Skeleton class="ml-1 h-3.5 w-20" />
								{:else if excluded || needsReview}
									<span class="px-1 text-sm text-fe-grey-400">—</span>
								{:else if exists}
									<span
										class="truncate px-1.5 text-sm text-fe-grey-400"
										title={`Owned by ${crmOwner(record)} in HubSpot — owners are only assigned to newly created records`}
									>
										{crmOwner(record)}
									</span>
								{:else}
									{@const owner = rowOwners.has(record.id)
										? (rowOwners.get(record.id) ?? null)
										: activeOwner}
									<DropdownMenu.Root
										onOpenChange={(open) => {
											if (open) ownerSearch = '';
										}}
									>
										<DropdownMenu.Trigger>
											{#snippet child({ props })}
												<button
													{...props}
													type="button"
													class="flex min-w-0 items-center gap-1 rounded-sm px-1.5 py-1 hover:bg-fe-grey-100"
													aria-label={`Owner for ${record.name}`}
												>
													<span
														class={cn(
															'truncate text-sm',
															owner ? 'text-fe-grey-900' : 'text-fe-grey-500 italic'
														)}
													>
														{owner ?? 'No owner'}
													</span>
													<Icon name="expand_more" class="shrink-0 text-[14px] text-fe-grey-400" />
												</button>
											{/snippet}
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="start" class="w-56">
											{@render ownerMenuItems(owner, (next) => rowOwners.set(record.id, next))}
											{#if rowOwners.has(record.id)}
												<DropdownMenu.Separator />
												<DropdownMenu.Item onclick={() => rowOwners.delete(record.id)}>
													Use default owner
												</DropdownMenu.Item>
											{/if}
										</DropdownMenu.Content>
									</DropdownMenu.Root>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{:else if step === 'preview'}
			<p class="py-2 text-center text-sm text-fe-grey-600">
				{count === 1 ? `This ${entityLabel(1)} has` : `These ${entityLabel(count)} have`} no mapped fields
				to push yet.
			</p>
		{/if}

		<Dialog.Footer>
			{#if step === 'review'}
				<p class="mr-auto self-center text-sm text-fe-grey-600">
					{#if unresolvedCount === 0}
						All resolved — nothing will be skipped.
					{:else}
						{unresolvedCount} unresolved — {unresolvedCount > 1 ? "they'll" : "it'll"} be skipped
						from the push.
					{/if}
				</p>
				<Dialog.Close>
					{#snippet child({ props })}
						<Button variant="outline" {...props}>Cancel</Button>
					{/snippet}
				</Dialog.Close>
				<Button onclick={() => (step = 'preview')}>Continue to preview</Button>
			{:else}
				{#if !searching && unresolvedCount > 0}
					<button
						type="button"
						class="mr-auto flex items-center gap-1.5 self-center text-sm text-fe-grey-600 transition-colors hover:text-fe-grey-900"
						onclick={() => (step = 'review')}
					>
						<Icon name="warning" class="text-base text-yellow-600" />
						{unresolvedCount} possible duplicate{unresolvedCount > 1 ? 's' : ''} skipped —
						<span class="underline underline-offset-2">review</span>
					</button>
				{/if}
				<Dialog.Close>
					{#snippet child({ props })}
						<Button variant="outline" {...props}>Cancel</Button>
					{/snippet}
				</Dialog.Close>
				<Button
					disabled={searching ||
						(pushCount === 0 && companyPushCount === 0) ||
						(primaryFields.length === 0 && companyTabFields.length === 0)}
					onclick={push}
				>
					{pushLabel}
				</Button>
			{/if}
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<script lang="ts" module>
	import type { TableColumn } from './data-table.svelte';

	export const PEOPLE_COLUMNS: TableColumn[] = [
		{ key: 'name', label: 'Name', icon: 'person' },
		{ key: 'jobTitle', label: 'Job title', icon: 'work' },
		{ key: 'company', label: 'Company', icon: 'domain' },
		{
			key: 'mobileNumber',
			label: 'Phone number',
			icon: 'custom-phone',
			enrichChip: 'bg-fe-brand-100'
		},
		{
			key: 'workEmail',
			label: 'Work email',
			icon: 'custom-work_email',
			enrichChip: 'bg-pink-100'
		},
		{
			key: 'personalEmail',
			label: 'Personal email',
			icon: 'custom-personal_email',
			enrichChip: 'bg-blue-100'
		},
		{ key: 'location', label: 'Location', icon: 'place' },
		{ key: 'socialUrl', label: 'Social URL', icon: 'link' },
		{ key: 'companyHeadcount', label: 'Company headcount', icon: 'groups' },
		{ key: 'companyLocation', label: 'Company location', icon: 'pin_drop' },
		{ key: 'companyIndustry', label: 'Company industry', icon: 'category' },
		{ key: 'companyFunding', label: 'Company funding', icon: 'paid' }
	];
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SvelteSet } from 'svelte/reactivity';
	import { page } from '$app/state';
	import {
		companyLogoUrl,
		contactPending,
		fieldAttempted,
		fieldPending,
		fieldValues,
		type Contact,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import EnrichDropdown from '../../(components)/enrich-dropdown.svelte';
	import type { EnrichField } from '../../(components)/enrich-fields';
	import DataTable, { type CellState, type TableRow } from './data-table.svelte';
	import { getSurface } from './surface';

	let {
		people,
		filtered = false,
		onClearFilters,
		selected,
		pageIds = $bindable([]),
		pageHeader,
		pageSubheader
	}: {
		people: Contact[];
		filtered?: boolean;
		onClearFilters?: () => void;
		selected?: SvelteSet<string>;
		pageIds?: string[];
		/** Page-scroll design — see data-table.svelte. */
		pageHeader?: Snippet;
		pageSubheader?: Snippet;
	} = $props();

	const surface = getSurface();

	const ENRICHABLE = new Set<string>(['mobileNumber', 'workEmail', 'personalEmail']);

	function cellState(row: TableRow, key: string): CellState {
		const contact = row as Contact;
		if (!ENRICHABLE.has(key)) {
			// Blank profile columns fill when a running job reaches the contact
			// (a reverse lookup even resolves the identity), so they read as
			// enriching until then. Existing values always win.
			const blank = !contact[key as keyof Contact];
			return blank && contactPending(contact) ? { kind: 'pending' } : { kind: 'default' };
		}
		const field = key as EnrichmentTarget;
		// A value that's already there (given or previously enriched) is never
		// masked by a running job — jobs only fill blanks.
		if (!contact[field]) {
			if (fieldPending(contact, field)) return { kind: 'pending' };
			if (fieldAttempted(contact, field)) return { kind: 'not-found' };
			// Blank fill-in rows keep plain editable cells, no Find button.
			return contact.name ? { kind: 'find' } : { kind: 'default' };
		}
		// Statuses only exist for enriched values — manual entries stay plain.
		if (!fieldAttempted(contact, field)) return { kind: 'default' };
		return { kind: 'values', values: fieldValues(contact, field) };
	}

	function cellLogo(row: TableRow, key: string): string | undefined {
		if (key !== 'company') return undefined;
		const company = (row as Contact).company;
		return company ? companyLogoUrl(company) : undefined;
	}
</script>

{#snippet findCell(row: TableRow, key: string)}
	<EnrichDropdown
		field={key as EnrichField}
		personName={row.name}
		preselectedListId={page.params.listId ?? null}
		onEnrich={(fields, listId) => surface.startEnrichment([row as Contact], fields, listId)}
	/>
{/snippet}

<DataTable
	rows={people}
	columns={PEOPLE_COLUMNS}
	{filtered}
	{onClearFilters}
	{selected}
	bind:pageIds
	{cellState}
	{cellLogo}
	{findCell}
	{pageHeader}
	{pageSubheader}
/>

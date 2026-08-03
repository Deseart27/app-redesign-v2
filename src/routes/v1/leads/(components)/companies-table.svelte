<script lang="ts" module>
	import type { TableColumn } from './data-table.svelte';

	export const COMPANY_COLUMNS: TableColumn[] = [
		{ key: 'name', label: 'Name', icon: 'domain' },
		{ key: 'website', label: 'Website', icon: 'language' },
		{ key: 'socialUrl', label: 'Social URL', icon: 'link' },
		{ key: 'headcount', label: 'Headcount', icon: 'groups' },
		{ key: 'location', label: 'Location', icon: 'pin_drop' },
		{ key: 'industry', label: 'Industry', icon: 'category' },
		{ key: 'funding', label: 'Funding', icon: 'paid' }
	];
</script>

<script lang="ts">
	import type { SvelteSet } from 'svelte/reactivity';
	import { companyLogoUrl, type Company } from '$lib/data/contacts.svelte';
	import DataTable, { type TableRow } from './data-table.svelte';

	let {
		companies,
		filtered = false,
		onClearFilters,
		selected,
		pageIds = $bindable([])
	}: {
		companies: Company[];
		filtered?: boolean;
		onClearFilters?: () => void;
		selected?: SvelteSet<string>;
		pageIds?: string[];
	} = $props();

	function cellLogo(row: TableRow, key: string): string | undefined {
		if (key !== 'name') return undefined;
		const company = row as Company;
		return companyLogoUrl(company.website || company.name);
	}
</script>

<DataTable
	rows={companies}
	columns={COMPANY_COLUMNS}
	entitySingular="company"
	entityPlural="companies"
	listType="company"
	emptyIcon="domain_disabled"
	{filtered}
	{onClearFilters}
	{selected}
	bind:pageIds
	{cellLogo}
/>

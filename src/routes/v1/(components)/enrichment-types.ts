import type { EnrichmentType } from '$lib/data/contacts.svelte';

/**
 * Shared config for enrichment Type filter menus (enrichments home and the
 * leads timeline sidebar) — same icons and chip colors as the New
 * Enrichment cards.
 */
export const TYPE_OPTIONS: Array<{
	value: EnrichmentType;
	label: string;
	icon: string;
	chip: string;
}> = [
	{
		value: 'contact-info',
		label: 'Contact enrichment',
		icon: 'auto_awesome',
		chip: 'bg-fe-brand-100 text-fe-brand-600'
	},
	{
		value: 'reverse-lookup',
		label: 'Reverse email lookup',
		icon: 'person_search',
		chip: 'bg-pink-100 text-pink-500'
	},
	{
		value: 'crm',
		label: 'CRM enrichment',
		icon: 'folder_shared',
		chip: 'bg-orange-100 text-orange-500'
	}
];

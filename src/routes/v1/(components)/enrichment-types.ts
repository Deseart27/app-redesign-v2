import type { EnrichmentJob, EnrichmentType } from '$lib/data/contacts.svelte';
import { typeChip } from './prototype-settings.svelte';

/**
 * Whether a job counts as the given Type filter option. CRM runs need
 * special-casing: adoptCrmJobsAsLeadImports retypes them to contact-info so
 * their rows open in the Leads views, but they keep their HubSpot source —
 * which is what identifies them as CRM enrichments (same rule as the CRM
 * page's history). Conversely they shouldn't answer to "Contact enrichment",
 * so the three options partition the history like the New Enrichment cards.
 */
export function jobMatchesType(job: EnrichmentJob, type: EnrichmentType): boolean {
	const isCrmRun = job.type === 'crm' || job.source === 'HubSpot';
	if (type === 'crm') return isCrmRun;
	return job.type === type && !isCrmRun;
}

/**
 * Shared config for enrichment Type filter menus (enrichments home and the
 * leads timeline sidebar) — same icons and chip colors as the New
 * Enrichment cards. Chips are getters so they follow the "Type colors"
 * prototype setting (colored identity vs uniform grey).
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
		get chip() {
			return typeChip('bg-fe-brand-100 text-fe-brand-600');
		}
	},
	{
		value: 'reverse-lookup',
		label: 'Reverse email lookup',
		icon: 'person_search',
		get chip() {
			return typeChip('bg-pink-100 text-pink-500');
		}
	},
	{
		value: 'crm',
		label: 'CRM enrichment',
		icon: 'folder_shared',
		get chip() {
			return typeChip('bg-orange-100 text-orange-500');
		}
	}
];

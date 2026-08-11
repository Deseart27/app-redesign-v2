import type { CrmTrigger } from '$lib/data/contacts.svelte';
import { typeChip } from './prototype-settings.svelte';

/**
 * The three ways a CRM enrichment can run. Shared vocabulary for the CRM
 * page's starter cards, the trigger chips on job rows/cards, and the
 * automation edit sheet — one icon + color per kind, everywhere.
 */
export type CrmEnrichmentKind = 'one-shot' | CrmTrigger;

export const CRM_ENRICHMENT_KINDS: Array<{
	kind: CrmEnrichmentKind;
	icon: string;
	chip: string;
	title: string;
	description: string;
}> = [
	{
		kind: 'one-shot',
		icon: 'send',
		get chip() {
			return typeChip('bg-fe-brand-100 text-fe-brand-600');
		},
		title: 'New one-shot enrichment',
		description: 'Enrich the CRM contacts matching a set of criteria, right now.'
	},
	{
		kind: 'scheduled',
		icon: 'event',
		get chip() {
			return typeChip('bg-blue-100 text-blue-600');
		},
		title: 'New scheduled enrichment',
		description: 'Enrich the contacts matching your criteria on a schedule (e.g, every day at 8pm).'
	},
	{
		kind: 'automatic',
		icon: 'auto_mode',
		get chip() {
			return typeChip('bg-green-100 text-green-600');
		},
		title: 'New automatic enrichment',
		description: 'Enrich contacts as soon as they match your criteria.'
	}
];

export function crmKindMeta(kind: CrmEnrichmentKind) {
	return CRM_ENRICHMENT_KINDS.find((candidate) => candidate.kind === kind)!;
}

/**
 * Trigger identity for runs spawned by an automation — same light chip
 * colors as the starter cards. In job rows and timeline cards the source
 * chip (HubSpot logo) stays the lead and the trigger shows as a small disc
 * on its corner; in places where the trigger is the subject itself (the
 * edit sheet's header, the job breadcrumb) it's a regular chip.
 */
export const CRM_TRIGGER_META: Record<CrmTrigger, { icon: string; chip: string; label: string }> = {
	scheduled: {
		icon: 'event',
		get chip() {
			return typeChip('bg-blue-100 text-blue-600');
		},
		label: 'Scheduled run'
	},
	automatic: {
		icon: 'auto_mode',
		get chip() {
			return typeChip('bg-green-100 text-green-600');
		},
		label: 'Automatic run'
	}
};

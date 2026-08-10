import { crmDb } from '$lib/data/contacts.svelte';

/**
 * UI state for the CRM automation edit sheet, which can open from anywhere
 * a run of the automation shows: the CRM page's history rows (right-click
 * or the more menu), the timeline job cards (right-click) and the leads
 * header's job breadcrumb. The sheet itself mounts in the v1 layout.
 */
export const automationUi = $state({ editingId: null as string | null });

export function editCrmAutomation(id: string) {
	automationUi.editingId = id;
}

/** The automation behind a job, if it still exists (edits go through it). */
export function crmAutomationFor(automationId: string | undefined) {
	if (!automationId) return undefined;
	return crmDb.automations.find((automation) => automation.id === automationId);
}

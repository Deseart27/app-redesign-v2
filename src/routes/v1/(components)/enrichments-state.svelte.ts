import { goto } from '$app/navigation';
import { jobLeadsPath, type EnrichmentJob } from '$lib/data/contacts.svelte';

/**
 * UI state for the enrichments right sidebar, shared between the sidebar
 * (in the leads layout) and the people tables that apply the filter.
 */
export const enrichmentUi = $state({
	/** Job currently used to filter the people tables, if any. */
	selectedJobId: null as string | null,
	/** Visible by default — the header's button toggles it. */
	collapsed: false,
	/**
	 * One-shot signal set when navigating to a job's people via
	 * {@link gotoJobLeads}: on arrival, the lists sidebar collapses its
	 * Lists section (only the active list's row, if any, stays visible),
	 * then clears the signal.
	 */
	collapseLists: false
});

export function toggleJobFilter(jobId: string) {
	enrichmentUi.selectedJobId = enrichmentUi.selectedJobId === jobId ? null : jobId;
}

/**
 * Opens a job's people view (the enrichment toasts and the dialog's
 * post-start redirect). Sets the filter state directly — the leads/CRM
 * layouts only adopt the URL's ?job= param when mounting fresh — and asks
 * the lists sidebar to collapse, whether the job lands on its list or on
 * the All people view. CRM arrivals keep their sidebar as-is.
 */
export async function gotoJobLeads(job: EnrichmentJob) {
	enrichmentUi.selectedJobId = job.id;
	// The flag is set only once navigation settled, so the sidebar never
	// consumes it against the page we're leaving.
	await goto(jobLeadsPath(job));
	if (job.type !== 'crm') enrichmentUi.collapseLists = true;
}

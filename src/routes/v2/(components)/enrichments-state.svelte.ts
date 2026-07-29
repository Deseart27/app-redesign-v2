/**
 * UI state for the enrichments right sidebar, shared between the sidebar
 * (in the leads layout) and the people tables that apply the filter.
 */
export const enrichmentUi = $state({
	/** Job currently used to filter the people tables, if any. */
	selectedJobId: null as string | null,
	/** Visible by default on Leads — the header's sparkle button toggles it. */
	collapsed: false
});

export function toggleJobFilter(jobId: string) {
	enrichmentUi.selectedJobId = enrichmentUi.selectedJobId === jobId ? null : jobId;
}

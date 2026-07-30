/**
 * UI state for the enrichments right sidebar, shared between the sidebar
 * (in the leads layout) and the people tables that apply the filter.
 */
export type MetricsView = 'donut' | 'bars';

export const enrichmentUi = $state({
	/** Job currently used to filter the people tables, if any. */
	selectedJobId: null as string | null,
	/** Visible by default on Leads — the header's sparkle button toggles it. */
	collapsed: false,
	/** Results chart style — donuts are the default; bars are the alternate. */
	metricsView: 'donut' as MetricsView
});

export function toggleJobFilter(jobId: string) {
	enrichmentUi.selectedJobId = enrichmentUi.selectedJobId === jobId ? null : jobId;
}

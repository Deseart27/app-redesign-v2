import { goto } from '$app/navigation';
import { page } from '$app/state';
import { jobLeadsPath, type EnrichmentJob } from '$lib/data/contacts.svelte';

/**
 * UI state for the enrichments right sidebar, shared between the sidebar
 * (in the leads layout) and the people tables that apply the filter.
 */
const ui = $state({
	collapsed: false,
	collapseLists: false
});

export const enrichmentUi = {
	/**
	 * Job currently used to filter the people tables, if any. The URL is
	 * the single source of truth — the ?job= param on leads/CRM views, the
	 * route param on /v1/enrichments/[jobId] — so filtered views are
	 * shareable and survive refresh and back/forward, and any navigation
	 * whose target doesn't carry the param (a list link, All people…)
	 * drops the filter on its own. Writes mirror into the URL with a
	 * replaceState goto (a route-owned selection can't be reassigned;
	 * {@link toggleJobFilter} navigates instead on the enrichments pages).
	 */
	get selectedJobId(): string | null {
		return page.url.searchParams.get('job') ?? page.params.jobId ?? null;
	},
	set selectedJobId(jobId: string | null) {
		if (jobId === page.url.searchParams.get('job')) return;
		const url = new URL(page.url.href);
		if (jobId) url.searchParams.set('job', jobId);
		else url.searchParams.delete('job');
		goto(url, { replaceState: true, keepFocus: true, noScroll: true });
	},
	/** Visible by default — the header's button toggles it. */
	get collapsed(): boolean {
		return ui.collapsed;
	},
	set collapsed(value: boolean) {
		ui.collapsed = value;
	},
	/**
	 * One-shot signal set when navigating to a job's people via
	 * {@link gotoJobLeads}: on arrival, the lists sidebar collapses its
	 * Lists section (only the active list's row, if any, stays visible),
	 * then clears the signal.
	 */
	get collapseLists(): boolean {
		return ui.collapseLists;
	},
	set collapseLists(value: boolean) {
		ui.collapseLists = value;
	}
};

export function toggleJobFilter(jobId: string) {
	const next = enrichmentUi.selectedJobId === jobId ? null : jobId;
	// On the enrichments pages the selection is the route itself, so hop
	// between job pages (clearing goes back to the enrichments home).
	if (page.params.jobId) {
		goto(next ? `/v1/enrichments/${next}` : '/v1/enrichments');
		return;
	}
	enrichmentUi.selectedJobId = next;
}

/**
 * Opens a job's people view (the enrichment toasts and the dialog's
 * post-start redirect). The target URL carries ?job=, which IS the filter
 * state, so it is on at first paint. It also asks the lists sidebar to
 * collapse, whether the job lands on its list or on the All people view.
 * CRM arrivals keep their sidebar as-is.
 */
export async function gotoJobLeads(job: EnrichmentJob) {
	await goto(jobLeadsPath(job));
	// The flag is set only once navigation settled, so the sidebar never
	// consumes it against the page we're leaving.
	if (job.type !== 'crm') enrichmentUi.collapseLists = true;
}

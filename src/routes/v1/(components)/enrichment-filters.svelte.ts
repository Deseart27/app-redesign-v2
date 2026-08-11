/**
 * Shared filter state for the enrichment timeline. Lives outside the
 * timeline component so the filter controls can render elsewhere (e.g.
 * as a single button in the sidebar header) while the timeline applies
 * them.
 */

import { SvelteSet } from 'svelte/reactivity';
import type { EnrichmentJob, EnrichmentStatus, EnrichmentType } from '$lib/data/contacts.svelte';
import { jobMatchesType } from './enrichment-types';

export const STATUS_OPTIONS: Array<{ value: EnrichmentStatus; label: string }> = [
	{ value: 'completed', label: 'Completed' },
	{ value: 'in-progress', label: 'In progress' },
	{ value: 'failed', label: 'Failed' }
];

/** Sentinel list-filter value for jobs that weren't started in any list. */
export const NO_LIST = 'no-list';
export const NO_LIST_LABEL = 'No list';

export class EnrichmentFilters {
	readonly owner = new SvelteSet<string>();
	/** Selected list ids — {@link NO_LIST} stands for jobs without a list. */
	readonly list = new SvelteSet<string>();
	readonly source = new SvelteSet<string>();
	readonly type = new SvelteSet<EnrichmentType>();
	readonly status = new SvelteSet<EnrichmentStatus>();

	get activeCount(): number {
		return this.owner.size + this.list.size + this.source.size + this.type.size + this.status.size;
	}

	clear() {
		this.owner.clear();
		this.list.clear();
		this.source.clear();
		this.type.clear();
		this.status.clear();
	}

	apply(jobs: EnrichmentJob[]): EnrichmentJob[] {
		return jobs.filter(
			(job) =>
				(this.owner.size === 0 || this.owner.has(job.createdBy)) &&
				(this.list.size === 0 || this.list.has(job.listId ?? NO_LIST)) &&
				(this.source.size === 0 || this.source.has(job.source)) &&
				(this.type.size === 0 ||
					[...this.type].some((type) => jobMatchesType(job, type))) &&
				(this.status.size === 0 || this.status.has(job.status))
		);
	}
}

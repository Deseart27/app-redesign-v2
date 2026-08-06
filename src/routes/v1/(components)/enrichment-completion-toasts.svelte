<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import {
		db,
		enrichmentJobName,
		enrichmentStats,
		jobLeadsPath
	} from '$lib/data/contacts.svelte';
	import { enrichmentUi } from './enrichments-state.svelte';

	/**
	 * Global watcher (mounted once in the v1 layout, renders nothing):
	 * toasts when an enrichment that ran during this session finishes.
	 */

	// Jobs seen in-progress this session — leaving that status is the
	// completion signal. Seeded already-completed jobs never enter the set,
	// so they don't toast on load.
	const seenRunning = new Set<string>();

	$effect(() => {
		for (const job of db.enrichments) {
			if (job.status === 'in-progress') {
				seenRunning.add(job.id);
			} else if (seenRunning.delete(job.id) && job.status === 'completed') {
				const stats = enrichmentStats(job);
				toast.success(`${enrichmentJobName(job)} finished`, {
					duration: 5000,
					description: `${stats.withResults} of ${stats.total} ${stats.total === 1 ? 'person' : 'people'} got results.`,
					action: {
						label: 'View enrichment',
						onClick: () => {
							// Set the filter state directly — the leads/CRM layouts
							// only adopt the URL's ?job= param when mounting fresh.
							enrichmentUi.selectedJobId = job.id;
							goto(jobLeadsPath(job));
						}
					}
				});
			}
		}
	});
</script>

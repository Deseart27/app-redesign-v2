<script lang="ts">
	import { LinkPreview } from 'bits-ui';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		db,
		enrichmentJobName,
		enrichmentStats,
		jobLeadsPath,
		jobUpdatedAt,
		type EnrichmentJob
	} from '$lib/data/contacts.svelte';
	import { enrichmentUi } from './enrichments-state.svelte';

	/**
	 * Navbar indicator for enrichments currently running: a spinner badge
	 * with the count, and a hover card listing the runs with live progress.
	 * Clicking a run opens its people; clicking the badge itself opens the
	 * Enrichments page. Renders nothing while no job is running.
	 */
	const runningJobs = $derived(
		db.enrichments
			.filter((job) => job.status === 'in-progress')
			.toSorted((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime())
	);

	function openJob(job: EnrichmentJob) {
		// Set the filter state directly — the leads/CRM layouts only adopt
		// the URL's ?job= param when they mount fresh.
		enrichmentUi.selectedJobId = job.id;
		goto(jobLeadsPath(job));
	}
</script>

{#if runningJobs.length > 0}
	<LinkPreview.Root openDelay={200} closeDelay={150}>
		<LinkPreview.Trigger
			href={resolve('/v1/enrichments')}
			class="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			aria-label={`${runningJobs.length} ${runningJobs.length === 1 ? 'enrichment' : 'enrichments'} running`}
		>
			<Badge variant="purple" size="lg" class="gap-1.5 pr-2.5 pl-2 text-sm">
				<Spinner class="size-3.5 text-primary" />
				<span class="flex items-center gap-1 font-medium">
					<span class="tabular-nums">{runningJobs.length}</span>
					<span class="opacity-75">running</span>
				</span>
			</Badge>
		</LinkPreview.Trigger>
		<LinkPreview.Portal>
			<LinkPreview.Content
				side="bottom"
				align="end"
				sideOffset={8}
				class="z-50 flex w-72 origin-(--transform-origin) flex-col rounded-md bg-popover p-2 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
			>
				<h3
					class="px-2.5 pt-1 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
				>
					Running enrichments
				</h3>
				{#each runningJobs as job (job.id)}
					{@const stats = enrichmentStats(job)}
					<Button
						variant="ghost"
						class="h-9 justify-start gap-2.5 text-start font-medium"
						onclick={() => openJob(job)}
					>
						<Spinner class="size-3.5 shrink-0 text-primary" />
						<span class="min-w-0 flex-1 truncate text-sm text-grey-950">
							{enrichmentJobName(job)}
						</span>
						<span class="shrink-0 text-xs font-normal text-grey-600 tabular-nums">
							{stats.processed}/{stats.total}
						</span>
					</Button>
				{/each}
			</LinkPreview.Content>
		</LinkPreview.Portal>
	</LinkPreview.Root>
{/if}

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Resizable from '$lib/components/ui/resizable';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		basePath,
		contactsInEnrichment,
		db,
		enrichmentJobName,
		enrichmentStats,
		formatCount,
		retryEnrichment,
		type EnrichmentJob
	} from '$lib/data/contacts.svelte';
	import { enrichmentUi } from '../(components)/enrichments-state.svelte';
	import ListMembershipMenu from '../leads/(components)/list-membership-menu.svelte';
	import PeopleTable from '../leads/(components)/people-table.svelte';
	import SearchHomeCard from '../search/(components)/search-home-card.svelte';
	import SearchSkeleton from '../search/(components)/search-skeleton.svelte';
	import EnrichmentDetailsSidebar from './(components)/enrichment-details-sidebar.svelte';
	import EnrichmentHistorySidebar from './(components)/enrichment-history-sidebar.svelte';
	import Badge from '$lib/components/ui/badge/badge.svelte';

	const selectedJob = $derived(
		db.enrichments.find((job) => job.id === enrichmentUi.selectedJobId) ?? null
	);
	const members = $derived(selectedJob ? contactsInEnrichment(selectedJob.id) : []);
	const hasJobs = $derived(db.enrichments.length > 0);

	function downloadCsv(job: EnrichmentJob) {
		const rows = contactsInEnrichment(job.id).map((contact) => [
			contact.name,
			contact.company,
			contact.jobTitle,
			contact.mobileNumber,
			contact.workEmail,
			contact.personalEmail
		]);
		const headers = [
			'Name',
			'Company',
			'Job title',
			'Mobile number',
			'Work email',
			'Personal email'
		];
		const escape = (value: string) =>
			/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
		const text = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
		const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `${enrichmentJobName(job).toLowerCase().replaceAll(' ', '-')}.csv`;
		anchor.click();
		URL.revokeObjectURL(url);
	}

	function retry(job: EnrichmentJob) {
		const next = retryEnrichment(job);
		enrichmentUi.selectedJobId = next.id;
		toast.success('Enrichment restarted', {
			description: 'The job is running again on the same people.'
		});
	}

	// PaneForge sizes panes in percentages; measuring the container lets us
	// express the sidebar's default/min/max widths in pixels (as in Leads).
	let containerWidth = $state(0);
	function toPercent(px: number, fallback: number): number {
		return containerWidth > 0 ? (px / containerWidth) * 100 : fallback;
	}
	const SIDEBAR = { default: 340, min: 220, max: 400 };
	const FALLBACK = { default: 24, min: 15, max: 28 };
</script>

<svelte:head>
	<title>Enrichments — FullEnrich</title>
</svelte:head>

<!-- 68px = top nav (56px) + bottom margin (12px) -->
<div
	bind:clientWidth={containerWidth}
	class="mb-3 flex h-[calc(100dvh-68px)] overflow-clip rounded-xl border border-grey-200 bg-white shadow-xs"
>
	<Resizable.PaneGroup direction="horizontal" class="min-w-0 flex-1">
		{#if hasJobs}
			<Resizable.Pane
				order={1}
				defaultSize={toPercent(SIDEBAR.default, FALLBACK.default)}
				minSize={toPercent(SIDEBAR.min, FALLBACK.min)}
				maxSize={toPercent(SIDEBAR.max, FALLBACK.max)}
				class="flex"
			>
				<EnrichmentHistorySidebar />
			</Resizable.Pane>
			<Resizable.Handle />
		{/if}

		<Resizable.Pane order={2} class="flex min-w-0 flex-col">
			{#if selectedJob}
				{@const stats = enrichmentStats(selectedJob, members)}
				<header
					class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-grey-200 px-3"
				>
					<div class="flex min-w-0 items-center gap-3 px-2">
						<span class="flex min-w-0 flex-col">
							<span class="truncate text-base font-medium text-grey-950">
								{enrichmentJobName(selectedJob)}
							</span>
							<!-- <span class="truncate text-xs text-grey-600">
								{#if selectedJob.status === 'in-progress'}
									Enriching… {stats.processed}/{stats.total} people
								{:else if selectedJob.status === 'failed'}
									Failed — no credits charged
								{:else}
									{formatCount(stats.total)} people · {Math.round(stats.successRate * 100)}% found
								{/if}
							</span> -->
						</span>
						<span class="flex shrink-0 items-center justify-center">
							{#if selectedJob.status === 'in-progress'}
								<Badge variant="purple" class="pl-1.5">
									<Spinner class="size-4 text-primary" />
									{stats.processed}/{stats.total} people
								</Badge>
							{:else if selectedJob.status === 'failed'}
								<Badge variant="red" class="pr-0.5 pl-1.5">
									<Icon name="error" class="text-sm text-red-400" />
									Failed
									{#if selectedJob.status === 'failed'}
										<Button
											size="xs"
											variant="destructive"
											class="h-full gap-px pr-1 pl-px"
											onclick={() => retry(selectedJob)}
										>
											<Icon name="play_arrow" class="text-sm" />
											Retry
										</Button>
									{/if}
								</Badge>
							{:else}
								<Badge variant="green" class="pl-1.5">
									<Icon name="check_circle" class="text-sm text-green-500" />
									Finished
								</Badge>
							{/if}
						</span>
					</div>

					<div class="flex shrink-0 items-center gap-2">
						<Button size="sm" variant="ghost" onclick={() => goto(basePath('people'))}>
							<Icon name="table_view" class="text-[16px] opacity-75" />
							View in leads
						</Button>

						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button size="sm" variant="outline" {...props}>
										<Icon name="playlist_add" class="text-[16px] opacity-60" />
										Add to list
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-64">
								<ListMembershipMenu type="people" {members} />
							</DropdownMenu.Content>
						</DropdownMenu.Root>

						<ButtonGroup.Root>
							<Button
								size="sm"
								variant="outline"
								disabled={selectedJob.status !== 'completed'}
								onclick={() => downloadCsv(selectedJob)}
							>
								<Icon name="download" class="text-[16px] opacity-60" />
								Download CSV
							</Button>
							<Button size="icon-sm" variant="outline" aria-label="Export to HubSpot">
								<Icon name="custom-hubspot" />
							</Button>
						</ButtonGroup.Root>
					</div>
				</header>

				<PeopleTable people={members} />
			{:else}
				<!-- Home: same skeleton backdrop + floating card as the Search page,
				     with the starter cards linking into the new-enrichment wizard. -->
				<div class="relative flex min-h-0 flex-1 flex-col">
					<SearchSkeleton />
					<SearchHomeCard />
				</div>
			{/if}
		</Resizable.Pane>

		{#if selectedJob}
			<Resizable.Handle />
			<!-- The details sidebar opens at its narrowest allowed width. -->
			<Resizable.Pane
				order={3}
				defaultSize={toPercent(SIDEBAR.min, FALLBACK.min)}
				minSize={toPercent(SIDEBAR.min, FALLBACK.min)}
				maxSize={toPercent(SIDEBAR.max, FALLBACK.max)}
				class="flex"
			>
				<EnrichmentDetailsSidebar />
			</Resizable.Pane>
		{/if}
	</Resizable.PaneGroup>
</div>

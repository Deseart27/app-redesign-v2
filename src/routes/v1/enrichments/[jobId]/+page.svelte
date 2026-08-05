<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Badge from '$lib/components/ui/badge/badge.svelte';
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
		retryEnrichment,
		type EnrichmentJob
	} from '$lib/data/contacts.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import ListMembershipMenu from '../../leads/(components)/list-membership-menu.svelte';
	import PeopleTable from '../../leads/(components)/people-table.svelte';
	import EnrichmentDetailsSidebar from '../(components)/enrichment-details-sidebar.svelte';
	import EnrichmentHistorySidebar from '../(components)/enrichment-history-sidebar.svelte';

	const job = $derived(db.enrichments.find(({ id }) => id === page.params.jobId) ?? null);
	const members = $derived(job ? contactsInEnrichment(job.id) : []);

	/** Leading icon chip per job source — same iconography as the timeline. */
	const SOURCE_META: Record<string, { icon: string; chip: string }> = {
		Manual: { icon: 'edit', chip: 'bg-pink-100 text-pink-500' },
		'CSV upload': { icon: 'upload_file', chip: 'bg-green-100 text-green-600' },
		Search: { icon: 'search', chip: 'bg-blue-100 text-blue-500' },
		API: { icon: 'code', chip: 'bg-grey-800 text-white' },
		Zapier: { icon: 'custom-zapier', chip: 'bg-orange-100' },
		Make: { icon: 'custom-make', chip: 'bg-purple-100' },
		n8n: { icon: 'custom-n8n', chip: 'bg-pink-100' },
		MCP: { icon: 'custom-mcp', chip: 'bg-yellow-100' },
		HubSpot: { icon: 'custom-hubspot', chip: 'bg-orange-100' }
	};

	function sourceMeta(source: string): { icon: string; chip: string } {
		return SOURCE_META[source] ?? SOURCE_META.Manual;
	}

	// The URL owns the selection here, but the timeline and details sidebar
	// read the shared state — adopt the param (before effects, so the
	// state→URL effect below sees them equal on mount) and on navigation.
	enrichmentUi.selectedJobId = page.params.jobId ?? null;
	$effect(() => {
		enrichmentUi.selectedJobId = page.params.jobId ?? null;
	});

	// Timeline rows toggle the shared state; follow with navigation. Clearing
	// the selection goes back to the enrichments home.
	$effect(() => {
		const target = enrichmentUi.selectedJobId;
		if (target !== page.params.jobId) {
			goto(target ? `/v1/enrichments/${target}` : '/v1/enrichments');
		}
	});

	// Unknown job id (bad deep link) — back to the home view.
	$effect(() => {
		if (!job) goto('/v1/enrichments');
	});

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
		goto(`/v1/enrichments/${next.id}`);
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
	<title>{job ? `${enrichmentJobName(job)} — FullEnrich` : 'Enrichments — FullEnrich'}</title>
</svelte:head>

{#if job}
	<!-- --page-offset = surrounding chrome, set by the v1 layout per nav design
	     (68px navbar: 56px top nav + 12px bottom margin; 24px sidebar). -->
	<div
		bind:clientWidth={containerWidth}
		class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
	>
		<Resizable.PaneGroup direction="horizontal" class="min-w-0 flex-1">
			<!-- The history sidebar for hopping between jobs — the home view
			     lists them in the page itself. -->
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

			<Resizable.Pane order={2} class="flex min-w-0 flex-col">
				{@const stats = enrichmentStats(job, members)}
				<header
					class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-3"
				>
					<div class="flex min-w-0 items-center gap-3 px-2">
						<!-- Source chip, like list icons in the Leads header. -->
						<span
							class="flex size-6 shrink-0 items-center justify-center rounded-sm {sourceMeta(
								job.source
							).chip}"
						>
							<Icon name={sourceMeta(job.source).icon} class="text-[15px]" />
						</span>
						<span class="flex min-w-0 flex-col">
							<span class="truncate text-base font-medium text-grey-950">
								{enrichmentJobName(job)}
							</span>
						</span>
						<span class="flex shrink-0 items-center justify-center">
							{#if job.status === 'in-progress'}
								<Badge variant="purple" class="pl-1.5">
									<Spinner class="size-4 text-primary" />
									{stats.processed}/{stats.total} people
								</Badge>
							{:else if job.status === 'failed'}
								<Badge variant="red" class="pr-0.5 pl-1.5">
									<Icon name="error" class="text-sm text-red-400" />
									Failed
									<Button
										size="xs"
										variant="destructive"
										class="h-full gap-px pr-1 pl-px"
										onclick={() => retry(job)}
									>
										<Icon name="play_arrow" class="text-sm" />
										Retry
									</Button>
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
						{#if job.type === 'crm'}
							<!-- CRM runs are written back to HubSpot *and* saved as
							     FullEnrich leads — both views apply. -->
							<Button size="sm" variant="ghost">
								View in HubSpot
								<Icon name="north_east" class="text-[16px] opacity-75" />
							</Button>
						{/if}
						<Button size="sm" variant="ghost" onclick={() => goto(basePath('people'))}>
							<Icon name="table_view" class="text-[16px] opacity-75" />
							View in lists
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
								disabled={job.status !== 'completed'}
								onclick={() => downloadCsv(job)}
							>
								<Icon name="download" class="text-[16px] opacity-60" />
								Download CSV
							</Button>
							{#if job.type !== 'crm'}
								<!-- CRM runs are already synced back — no manual export. -->
								<Button size="icon-sm" variant="outline" aria-label="Export to HubSpot">
									<Icon name="custom-hubspot" />
								</Button>
							{/if}
						</ButtonGroup.Root>
					</div>
				</header>

				<PeopleTable people={members} />
			</Resizable.Pane>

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
		</Resizable.PaneGroup>
	</div>
{/if}

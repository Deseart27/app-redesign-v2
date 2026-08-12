<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { SvelteSet } from 'svelte/reactivity';
	import { fly, scale } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		adoptCrmJobsAsLeadImports,
		crmDb,
		db,
		jobUpdatedAt,
		type EnrichmentJob,
		type EnrichmentStatus
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import {
		CRM_ENRICHMENT_KINDS,
		type CrmEnrichmentKind
	} from '../../(components)/crm-enrichment-kinds';
	import { crmSync, crmSyncMeta } from '../../(components)/crm-sync.svelte';
	import { STATUS_OPTIONS } from '../../(components)/enrichment-filters.svelte';
	import { crmEnrichmentHref } from '../../(components)/new-enrichment-dialog.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import EnrichmentJobRow from '../../enrichments/(components)/enrichment-job-row.svelte';
	import CrmAutomationGroup from './crm-automation-group.svelte';

	// The 'Simple' CRM design (CRM_DESIGNS in prototype-settings.svelte.ts):
	// the CRM tab is this one enrichments-style home, rendered at /v1/crm.

	// Every run is a lead import here: the v1 layout already adopts the
	// seeded mirror-style runs, this catches any started from the advanced
	// CRM views (still URL-reachable) during the session — so all rows open
	// in the Lists views like any other enrichment.
	adoptCrmJobsAsLeadImports();

	// The simple CRM variant: one enrichments-style page — starter cards for
	// the three enrichment kinds and a history of CRM runs. The cards follow
	// the prototype's "New enrichment flow" setting via crmEnrichmentHref:
	// per-kind pages under /v1/crm/new, or the wizard dialog (?kind=crm&crm=…).

	// Dialog flow: the card whose kind the open wizard is preset to
	// highlights, like the Enrichments home cards.
	const selectedKind = $derived.by<CrmEnrichmentKind | null>(() => {
		if (page.url.searchParams.get('kind') !== 'crm') return null;
		const value = page.url.searchParams.get('crm');
		return CRM_ENRICHMENT_KINDS.some((card) => card.kind === value)
			? (value as CrmEnrichmentKind)
			: 'one-shot';
	});

	// Old ?new=<kind> deep links (the previous in-page wizard) forward to
	// whichever flow is active.
	$effect(() => {
		const value = page.url.searchParams.get('new');
		if (value === null) return;
		const kind = CRM_ENRICHMENT_KINDS.some((card) => card.kind === value) ? value : 'one-shot';
		goto(
			prototypeSettings.enrichmentFlow === 'inline'
				? `/v1/crm/new/${kind}`
				: `/v1/crm?kind=crm${kind === 'one-shot' ? '' : `&crm=${kind}`}`,
			{ replaceState: true }
		);
	});

	// Every HubSpot-sourced run belongs here — mirror runs from the full CRM
	// variant and list imports started from this page alike.
	const crmJobs = $derived(
		db.enrichments
			.filter((job) => job.source === 'HubSpot')
			.toSorted((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime())
	);

	// --- Filters — same pill anatomy as the Enrichments home, tuned to what
	// varies here: the owner, the enrichment kind (one-shot / scheduled /
	// automatic) and the status. Source is always HubSpot.

	const ownerFilter = new SvelteSet<string>();
	const typeFilter = new SvelteSet<CrmEnrichmentKind>();
	const statusFilter = new SvelteSet<EnrichmentStatus>();

	const owners = $derived([...new Set(crmJobs.map((job) => job.createdBy))]);

	/** Runs without a trigger were started by hand — one-shot. */
	function jobKind(trigger: string | undefined): CrmEnrichmentKind {
		return (trigger as CrmEnrichmentKind | undefined) ?? 'one-shot';
	}

	/** Short pill/menu names — the cards' titles minus " enrichment". */
	const TYPE_LABELS: Record<CrmEnrichmentKind, string> = {
		'one-shot': 'One-shot',
		scheduled: 'Scheduled',
		automatic: 'Automatic'
	};

	const activeFilterCount = $derived(ownerFilter.size + typeFilter.size + statusFilter.size);

	function clearFilters() {
		ownerFilter.clear();
		typeFilter.clear();
		statusFilter.clear();
	}

	/** Pill label: base name, the single selected value, or "Base · n". */
	function pillLabel(base: string, selected: string[]): string {
		if (selected.length === 0) return base;
		if (selected.length === 1) return selected[0];
		return `${base} · ${selected.length}`;
	}

	// The HubSpot connection's state — same source as the navbar tab's dot,
	// switchable from the command palette to demo the three states.
	const sync = $derived(crmSyncMeta(crmSync.status));

	const filteredJobs = $derived(
		crmJobs.filter(
			(job) =>
				(ownerFilter.size === 0 || ownerFilter.has(job.createdBy)) &&
				(typeFilter.size === 0 || typeFilter.has(jobKind(job.trigger))) &&
				(statusFilter.size === 0 || statusFilter.has(job.status))
		)
	);

	// The history interleaves flat one-shot rows with one accordion group
	// per automation, everything sorted by latest activity: a group counts
	// as of its newest run — so when an automation fires again it rises to
	// the top — and an automation that hasn't run yet counts as of its
	// creation (it still deserves a row, with an empty fold).
	type HistoryEntry =
		| { kind: 'job'; job: EnrichmentJob }
		| { kind: 'automation'; automationId: string; jobs: EnrichmentJob[] };

	const historyEntries = $derived.by<HistoryEntry[]>(() => {
		const entries: Array<{ at: number; entry: HistoryEntry }> = [];
		const groups = new Map<string, EnrichmentJob[]>();
		for (const job of filteredJobs) {
			const at = new Date(jobUpdatedAt(job)).getTime();
			if (!job.automationId) {
				entries.push({ at, entry: { kind: 'job', job } });
				continue;
			}
			const group = groups.get(job.automationId);
			if (group) {
				group.push(job);
			} else {
				const jobs = [job];
				groups.set(job.automationId, jobs);
				entries.push({ at, entry: { kind: 'automation', automationId: job.automationId, jobs } });
			}
		}
		// Automations without any run at all (fresh schedules). Ones whose
		// runs merely fell out of the filters stay hidden with them; the
		// status filter can't match an automation that never ran.
		for (const automation of crmDb.automations) {
			if (crmJobs.some((job) => job.automationId === automation.id)) continue;
			const matches =
				(ownerFilter.size === 0 || ownerFilter.has(automation.createdBy)) &&
				(typeFilter.size === 0 || typeFilter.has(automation.trigger)) &&
				statusFilter.size === 0;
			if (!matches) continue;
			entries.push({
				at: new Date(automation.createdAt).getTime(),
				entry: { kind: 'automation', automationId: automation.id, jobs: [] }
			});
		}
		return entries.toSorted((a, b) => b.at - a.at).map((item) => item.entry);
	});
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
	<div class="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-6 py-12">
		<header class="flex items-center justify-between gap-2">
			<h1 class="text-xl font-medium text-fe-grey-950">New CRM enrichment</h1>

			<!-- HubSpot sync status — dot + label, details on hover. -->
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="ghost" size="xs" class="text-muted-foreground">
							<span class={cn('size-1.5 shrink-0 rounded-full', sync.dot)}></span>
							{sync.label}
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content
					side="bottom"
					align="end"
					class="flex max-w-48 flex-col items-stretch gap-1 p-2.5 text-xs"
				>
					<span class="flex items-center gap-1.5 font-medium">
						<span class={cn('size-1.5 rounded-full', sync.dot)}></span>
						{sync.label}
					</span>
					<p class="opacity-70">{sync.detail}</p>
					<p class="opacity-50">{sync.timestamp}</p>
				</Tooltip.Content>
			</Tooltip.Root>
		</header>

		<!-- Starter cards — one per enrichment kind, same anatomy as the
		     Enrichments home cards. They follow the "New enrichment flow"
		     setting: per-kind wizard pages, or the wizard dialog in place. -->
		<section class="grid grid-cols-3 gap-3">
			{#each CRM_ENRICHMENT_KINDS as card (card.kind)}
				{@const selected = card.kind === selectedKind}
				<!-- Linked card: opens the wizard preset to this kind (or
				     deselects when already active in the dialog flow). -->
				<Card.Root
					href={selected ? '/v1/crm' : crmEnrichmentHref(card.kind)}
					data-sveltekit-noscroll
					aria-current={selected ? 'true' : undefined}
					class={cn(
						'group relative min-h-32 items-start gap-3 p-4',
						selected &&
							'shadow-[0px_0px_0px_3px_var(--color-fe-brand-100)] ring-fe-brand-300 hover:shadow-[0px_0px_0px_3px_var(--color-fe-brand-100)]'
					)}
				>
					<span class={cn('flex size-6 items-center justify-center rounded-sm', card.chip)}>
						{#if !selected}
							<!-- Hovering hints at the action. -->
							<Icon name={card.icon} class="text-[18px] group-hover:hidden" />
							<Icon name="add" class="hidden text-[18px] group-hover:block" />
						{:else}
							<Icon name={card.icon} class="text-[18px]" />
						{/if}
					</span>
					{#if selected}
						<span
							class="absolute top-[15px] right-[15px] flex size-4 items-center justify-center rounded-full bg-fe-brand-500 text-white ring-2 ring-fe-brand-200 ring-offset-1"
							in:scale={{ start: 0.6, duration: 150, easing: cubicOut }}
						>
							<Icon name="check" class="text-[14px]" />
						</span>
					{/if}
					<div class="flex flex-col gap-1">
						<h2 class="text-sm font-medium text-fe-grey-900">{card.title}</h2>
						<p class="text-xs leading-relaxed text-fe-grey-700">{card.description}</p>
					</div>
				</Card.Root>
			{/each}
		</section>

	{#if crmJobs.length === 0 && crmDb.automations.length === 0}
		<Empty.Root class="rounded-xl border border-border">
				<Empty.Header>
					<Empty.Title class="text-base">No CRM enrichments yet</Empty.Title>
					<Empty.Description class="text-sm">
						Refresh your HubSpot records with verified numbers, emails and B2B profile data — start
						one with the cards above.
					</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<!-- Job history — same header row and filter pills as the
			     Enrichments home. -->
			<section class="flex flex-col gap-4" in:fly={{ y: 8, duration: 250, easing: cubicOut }}>
				<header class="flex items-center justify-between gap-2">
					<h2 class="text-base font-medium text-fe-grey-950">Enrichment history</h2>

					<div class="flex flex-wrap items-center gap-1.5">
						<span class="mr-1 text-sm text-muted-foreground">Filter by</span>
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="outline"
										size="xs"
										class={cn(
											'max-w-36 rounded-full',
											ownerFilter.size > 0 &&
												'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
										)}
									>
										<span class="truncate">{pillLabel('Owner', [...ownerFilter])}</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-48">
								{#each owners as owner (owner)}
									<DropdownMenu.CheckboxItem
										checked={ownerFilter.has(owner)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) ownerFilter.add(owner);
											else ownerFilter.delete(owner);
										}}
									>
										{owner}
									</DropdownMenu.CheckboxItem>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>

						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="outline"
										size="xs"
										class={cn(
											'max-w-36 rounded-full',
											typeFilter.size > 0 &&
												'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
										)}
									>
										<span class="truncate">
											{pillLabel(
												'Type',
												[...typeFilter].map((kind) => TYPE_LABELS[kind])
											)}
										</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-48">
								{#each CRM_ENRICHMENT_KINDS as card (card.kind)}
									<DropdownMenu.CheckboxItem
										checked={typeFilter.has(card.kind)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) typeFilter.add(card.kind);
											else typeFilter.delete(card.kind);
										}}
									>
										<span
											class={cn(
												'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
												card.chip
											)}
										>
											<Icon name={card.icon} class="text-[13px]" />
										</span>
										{TYPE_LABELS[card.kind]}
									</DropdownMenu.CheckboxItem>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>

						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="outline"
										size="xs"
										class={cn(
											'max-w-36 rounded-full',
											statusFilter.size > 0 &&
												'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
										)}
									>
										<span class="truncate">
											{pillLabel(
												'Status',
												STATUS_OPTIONS.filter((option) => statusFilter.has(option.value)).map(
													(option) => option.label
												)
											)}
										</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-40">
								{#each STATUS_OPTIONS as option (option.value)}
									<DropdownMenu.CheckboxItem
										checked={statusFilter.has(option.value)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) statusFilter.add(option.value);
											else statusFilter.delete(option.value);
										}}
									>
										{option.label}
									</DropdownMenu.CheckboxItem>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					</div>
				</header>

				{#if historyEntries.length === 0}
					<Empty.Root class="rounded-xl border border-border">
						<Empty.Header>
							<Empty.Title class="text-base">No enrichments found</Empty.Title>
							<Empty.Description class="text-sm">
								Adjust your filters to see CRM enrichment jobs.
							</Empty.Description>
						</Empty.Header>
						{#if activeFilterCount > 0}
							<Empty.Content>
								<Button variant="outline" size="xs" onclick={clearFilters}>
									<Icon name="filter_list_off" class="text-[16px] opacity-60" />
									Clear filters
								</Button>
							</Empty.Content>
						{/if}
					</Empty.Root>
				{:else}
					<div
						class="flex flex-col divide-y divide-fe-grey-100 rounded-xl border border-border bg-white shadow-xs"
					>
						{#each historyEntries as entry (entry.kind === 'job' ? entry.job.id : entry.automationId)}
							{#if entry.kind === 'job'}
								<EnrichmentJobRow job={entry.job} />
							{:else}
								<CrmAutomationGroup automationId={entry.automationId} jobs={entry.jobs} />
							{/if}
						{/each}
					</div>
				{/if}
			</section>
		{/if}
	</div>
</div>

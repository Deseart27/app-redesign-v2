<script lang="ts">
	import { mergeProps } from 'bits-ui';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Progress from '$lib/components/ui/progress/progress.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		contactsInEnrichment,
		db,
		emailStatus,
		enrichmentJobName,
		enrichmentStats,
		fieldAttempted,
		formatCount,
		phoneStatus,
		relativeTime,
		type Contact,
		type EnrichmentJob,
		type EnrichmentStatus,
		type EnrichmentTarget,
		type EnrichmentType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { enrichmentUi, toggleJobFilter } from '../../(components)/enrichments-state.svelte';
	import StatDonut from './stat-donut.svelte';

	let {
		title = 'Details',
		collapsible = true,
		showFilters = false,
		showAnalytics = true,
		showJobs = true
	}: {
		title?: string;
		/** Shows the collapse button (the leads layout re-opens it). */
		collapsible?: boolean;
		/** Shows owner / type / status chips above the job list. */
		showFilters?: boolean;
		/** Shows the per-field result donuts. */
		showAnalytics?: boolean;
		/** Shows the enrichment job cards. */
		showJobs?: boolean;
	} = $props();

	/** Field rows shown in the analytics panel, matching the table chips. */
	const FIELD_META: Record<EnrichmentTarget, { icon: string; label: string; chip: string }> = {
		mobileNumber: { icon: 'custom-phone', label: 'Phone numbers', chip: 'bg-brand-100' },
		workEmail: { icon: 'custom-work_email', label: 'Work emails', chip: 'bg-pink-100' },
		personalEmail: { icon: 'custom-personal_email', label: 'Personal emails', chip: 'bg-blue-100' }
	};

	// Newest first. Jobs and lists are only related through their people:
	// the all-people page shows every job, a list page shows the jobs at
	// least one of its members went through.
	const jobs = $derived.by(() => {
		const listId = page.params.listId;
		const inList = listId
			? new Set(
					db.contacts.flatMap((contact) =>
						contact.listIds.includes(listId) ? contact.enrichmentIds : []
					)
				)
			: null;
		return db.enrichments
			.filter((job) => !inList || inList.has(job.id))
			.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
	});

	// A job filter picked on another page could silently keep filtering the
	// table here, so drop it when the job isn't shown in this sidebar.
	// (Chip filters below don't count — they only narrow the visible list.)
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId && !jobs.some((job) => job.id === jobId)) {
			enrichmentUi.selectedJobId = null;
		}
	});

	// ---- Owner / type / status chip filters (enrichments page only) ---------

	const TYPE_LABELS: Record<EnrichmentType, string> = {
		'contact-info': 'Contact info',
		'reverse-lookup': 'Reverse lookup',
		crm: 'CRM'
	};
	const STATUS_LABELS: Record<EnrichmentStatus, string> = {
		completed: 'Completed',
		'in-progress': 'In progress',
		failed: 'Failed'
	};

	let ownerFilter = $state<string | null>(null);
	let typeFilter = $state<EnrichmentType | null>(null);
	let statusFilter = $state<EnrichmentStatus | null>(null);

	const owners = $derived([...new Set(jobs.map((job) => job.createdBy))]);
	const filtersActive = $derived(
		ownerFilter !== null || typeFilter !== null || statusFilter !== null
	);
	const visibleJobs = $derived(
		jobs.filter(
			(job) =>
				(ownerFilter === null || job.createdBy === ownerFilter) &&
				(typeFilter === null || job.type === typeFilter) &&
				(statusFilter === null || job.status === statusFilter)
		)
	);

	// On a list page, a job's numbers describe its members in that list —
	// not the whole run — so they match what the table can show.
	function statsFor(job: EnrichmentJob) {
		const listId = page.params.listId;
		const members = contactsInEnrichment(job.id);
		return enrichmentStats(
			job,
			listId ? members.filter((contact) => contact.listIds.includes(listId)) : members
		);
	}

	// Contacts the top stats describe: the open list (or all people),
	// narrowed by the active job filter so the donuts follow the table.
	const scopeContacts = $derived.by(() => {
		const listId = page.params.listId;
		const jobId = enrichmentUi.selectedJobId;
		return db.contacts.filter(
			(contact) =>
				(!listId || contact.listIds.includes(listId)) &&
				(!jobId || contact.enrichmentIds.includes(jobId))
		);
	});

	// Donuts only describe people an enrichment actually tried that field on —
	// "Not found" means enriched with no result, never "not enriched yet".
	function emailResultsFor(contacts: Contact[], field: 'workEmail' | 'personalEmail') {
		const results = { total: 0, valid: 0, catchAll: 0, invalid: 0, notFound: 0 };
		for (const contact of contacts) {
			if (!fieldAttempted(contact, field)) continue;
			results.total++;
			const status = emailStatus(contact, field);
			if (status === null) results.notFound++;
			else if (status === 'valid') results.valid++;
			else if (status === 'catch-all') results.catchAll++;
			else results.invalid++;
		}
		return results;
	}

	const workEmailResults = $derived(emailResultsFor(scopeContacts, 'workEmail'));
	const personalEmailResults = $derived(emailResultsFor(scopeContacts, 'personalEmail'));

	const phoneResults = $derived.by(() => {
		const results = { total: 0, mobile: 0, landline: 0, notFound: 0 };
		for (const contact of scopeContacts) {
			if (!fieldAttempted(contact, 'mobileNumber')) continue;
			results.total++;
			const status = phoneStatus(contact);
			if (status === null) results.notFound++;
			else if (status === 'mobile') results.mobile++;
			else results.landline++;
		}
		return results;
	});

	function percent(fraction: number): string {
		return `${Math.round(fraction * 100)}%`;
	}
</script>

<!-- Width and left divider come from the resizable pane wrapping this.
     When collapsed, the leads header's sparkle button brings it back. -->
<aside class="flex w-full min-w-0 flex-col">
	<!-- Fixed h-14 keeps the bottom border flush with the leads header's. -->
	<div class="flex h-14 shrink-0 items-center justify-between border-b border-grey-200 px-3">
		<h2 class="text-sm font-medium text-grey-900">{title}</h2>
		{#if collapsible}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Hide enrichments"
				onclick={() => (enrichmentUi.collapsed = true)}
			>
				<Icon name="menu_open" class="rotate-180 text-[18px] text-grey-600" />
			</Button>
		{/if}
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<!-- Results — a field's section only exists once someone was enriched for it. -->
		{#if showAnalytics && phoneResults.total > 0}
			<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-brand-100"
						>
							<Icon name="custom-phone" class="text-[11px]" />
						</span>
						Mobile numbers
					</h3>
					<div class="px-2.5">
						<StatDonut
							total={phoneResults.total}
							segments={[
								{ label: 'Found', count: phoneResults.mobile, color: 'var(--color-green-500)' },
								{
									label: 'Landline',
									count: phoneResults.landline,
									color: 'var(--color-yellow-500)'
								},
								{ label: 'Not found', count: phoneResults.notFound, color: 'var(--grey-300)' }
							]}
						/>
					</div>
				</div>
			</section>
		{/if}

		{#if showAnalytics && workEmailResults.total > 0}
			<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-pink-100"
						>
							<Icon name="custom-work_email" class="text-[11px]" />
						</span>
						Work emails
					</h3>
					<div class="px-2.5">
						<StatDonut
							total={workEmailResults.total}
							segments={[
								{ label: 'Valid', count: workEmailResults.valid, color: 'var(--color-green-500)' },
								{
									label: 'Catch-all',
									count: workEmailResults.catchAll,
									color: 'var(--color-yellow-500)'
								},
								{
									label: 'Invalid',
									count: workEmailResults.invalid,
									color: 'var(--color-red-400)'
								},
								{ label: 'Not found', count: workEmailResults.notFound, color: 'var(--grey-300)' }
							]}
						/>
					</div>
				</div>
			</section>
		{/if}

		{#if showAnalytics && personalEmailResults.total > 0}
			<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-blue-100"
						>
							<Icon name="custom-personal_email" class="text-[11px]" />
						</span>
						Personal emails
					</h3>
					<div class="px-2.5">
						<StatDonut
							total={personalEmailResults.total}
							segments={[
								{
									label: 'Valid',
									count: personalEmailResults.valid,
									color: 'var(--color-green-500)'
								},
								{
									label: 'Catch-all',
									count: personalEmailResults.catchAll,
									color: 'var(--color-yellow-500)'
								},
								{
									label: 'Invalid',
									count: personalEmailResults.invalid,
									color: 'var(--color-red-400)'
								},
								{
									label: 'Not found',
									count: personalEmailResults.notFound,
									color: 'var(--grey-300)'
								}
							]}
						/>
					</div>
				</div>
			</section>
		{/if}

		<!-- Enrichment jobs -->
		{#if showJobs}
			<section class="flex flex-col px-2 py-4">
				<h3
					class="px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
				>
					Enrichment Jobs
				</h3>

				{#if showFilters && jobs.length > 0}
					<div class="flex flex-wrap items-center gap-1 px-2.5 pb-3">
						{@render filterChip(
							'Owner',
							ownerFilter,
							owners.map((owner) => ({ value: owner, label: owner })),
							(value) => (ownerFilter = value)
						)}
						{@render filterChip(
							'Type',
							typeFilter,
							Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label })),
							(value) => (typeFilter = value as EnrichmentType | null)
						)}
						{@render filterChip(
							'Status',
							statusFilter,
							Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
							(value) => (statusFilter = value as EnrichmentStatus | null)
						)}
						{#if filtersActive}
							<button
								type="button"
								class="flex h-6 cursor-pointer items-center rounded-full px-1.5 text-xs text-grey-600 transition-colors hover:text-grey-900"
								onclick={() => {
									ownerFilter = null;
									typeFilter = null;
									statusFilter = null;
								}}
							>
								Clear
							</button>
						{/if}
					</div>
				{/if}

				{#if jobs.length === 0}
					<p class="px-2.5 py-4 text-center text-sm text-grey-600">
						No one in this list has been enriched yet.
					</p>
				{:else if visibleJobs.length === 0}
					<p class="px-2.5 py-4 text-center text-sm text-grey-600">
						No enrichments match these filters.
					</p>
				{/if}
				<Tooltip.Provider delayDuration={200}>
					{#each visibleJobs as job (job.id)}
						{@const selected = enrichmentUi.selectedJobId === job.id}
						{@const stats = statsFor(job)}
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<button
										type="button"
										{...mergeProps(props, { onclick: () => toggleJobFilter(job.id) })}
										class={cn(
											'mb-0.5 flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 text-left transition-colors',
											selected ? 'bg-grey-100 hover:bg-grey-50' : 'hover:bg-accent',
											!selected && enrichmentUi.selectedJobId && 'opacity-50'
										)}
									>
										<span class="flex size-6 shrink-0 items-center justify-center">
											{#if job.status === 'in-progress'}
												<Spinner class="size-4 text-primary" />
											{:else if job.status === 'failed'}
												<Icon name="error" class="text-base text-red-400" />
											{:else}
												<Icon name="check_circle" class="text-base text-green-500" />
											{/if}
										</span>

										<span class="flex min-w-0 flex-1 flex-col">
											<span
												class="flex items-center gap-1 truncate text-sm font-medium text-grey-950"
											>
												<span class="truncate">{enrichmentJobName(job)}</span>
											</span>
											<span class="truncate text-xs text-grey-600">
												{relativeTime(job.createdAt)} · {job.createdBy}
											</span>
										</span>

										{#if selected}
											<span class="text-xs font-medium text-brand-600">Clear</span>
										{/if}

										<span
											class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-grey-200 bg-white px-1.5"
										>
											<Icon name="group" class="text-[14px] text-grey-600 opacity-60" />
											<span class="text-xs font-medium text-grey-700 tabular-nums">
												{formatCount(stats.total)}
											</span>
										</span>
									</button>
								{/snippet}
							</Tooltip.Trigger>

							<Tooltip.Content
								side="left"
								sideOffset={8}
								class="flex w-72 flex-col items-stretch gap-3 rounded-lg border border-grey-200 bg-white p-3 text-grey-900 shadow-md"
								arrowClasses="bg-white fill-white"
							>
								{#if job.status === 'failed'}
									<p class="text-xs leading-relaxed text-red-500">
										This enrichment failed before processing any contact. No credits were charged.
									</p>
								{:else}
									{#if job.status === 'in-progress'}
										<div class="flex flex-col gap-1.5 border-b border-grey-200 pb-3">
											<div class="flex items-center justify-between text-xs text-grey-600">
												<span class="flex items-center gap-1.5">
													<Spinner class="size-3 text-primary" />
													Enriching...
												</span>
												<span class="tabular-nums">{stats.processed}/{stats.total} contacts</span>
											</div>
											<Progress value={stats.processed} max={stats.total} class="h-1" />
										</div>
									{/if}

									<div class="flex flex-col gap-2">
										{#each job.targets as target (target)}
											{@const found =
												target === 'mobileNumber'
													? stats.phoneFound
													: target === 'workEmail'
														? stats.workEmailFound
														: stats.personalEmailFound}
											<div class="flex items-center gap-2">
												<span
													class={cn(
														'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
														FIELD_META[target].chip
													)}
												>
													<Icon name={FIELD_META[target].icon} class="text-[13px]" />
												</span>
												<span class="min-w-0 flex-1 truncate text-sm text-grey-700">
													{FIELD_META[target].label}
												</span>
												<span class="text-sm font-medium text-grey-900 tabular-nums">{found}</span>
												<!-- <span class="w-8 text-right text-xs text-grey-600 tabular-nums">
												{stats.processed === 0 ? '—' : percent(found / stats.processed)}
											</span> -->
											</div>
										{/each}
									</div>

									<div class="flex flex-col gap-2 border-t border-grey-200 pt-3">
										<div class="flex items-center gap-2">
											<Icon name="storage" class="text-[16px] text-grey-600 opacity-70" />
											<span class="flex-1 text-sm text-grey-700">Providers checked</span>
											<span class="text-sm font-medium text-grey-900 tabular-nums">
												{job.providersChecked}
											</span>
										</div>
										<div class="flex items-center gap-2">
											<Icon name="insights" class="text-[16px] text-grey-600 opacity-70" />
											<span class="flex-1 text-sm text-grey-700">Success rate</span>
											<span class="text-sm font-medium text-grey-900 tabular-nums">
												{stats.processed === 0 ? '—' : percent(stats.successRate)}
											</span>
										</div>
										<div class="flex items-center gap-2">
											<Icon name="custom-credits" class="text-[16px]" />
											<span class="flex-1 text-sm text-grey-700">Credits spent</span>
											<span class="text-sm font-medium text-grey-900 tabular-nums">
												{stats.creditsSpent.toLocaleString('en-US')}
											</span>
										</div>
									</div>
								{/if}

								<div
									class="flex items-center gap-2 border-t border-grey-200 pt-3 text-xs text-grey-600"
								>
									<Icon name="upload_file" class="text-[14px] opacity-70" />
									<span class="min-w-0 flex-1 truncate">From {job.source}</span>
									<span class="shrink-0">by {job.createdBy.split(' ')[0]}</span>
								</div>
							</Tooltip.Content>
						</Tooltip.Root>
					{/each}
				</Tooltip.Provider>
			</section>
		{/if}
	</div>
</aside>

{#snippet filterChip(
	placeholder: string,
	current: string | null,
	options: Array<{ value: string; label: string }>,
	set: (value: string | null) => void
)}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<button
					type="button"
					{...props}
					class={cn(
						'flex h-6 cursor-pointer items-center gap-1 rounded-full border px-2 text-xs transition-colors',
						current !== null
							? 'border-brand-200 bg-brand-50 font-medium text-brand-800'
							: 'border-grey-200 bg-white text-grey-600 hover:bg-grey-50'
					)}
				>
					{options.find((option) => option.value === current)?.label ?? placeholder}
					<Icon name="expand_more" class="text-[12px] opacity-60" />
				</button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-44">
			{#each options as option (option.value)}
				<DropdownMenu.CheckboxItem
					checked={current === option.value}
					onCheckedChange={(checked) => set(checked ? option.value : null)}
				>
					{option.label}
				</DropdownMenu.CheckboxItem>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/snippet}

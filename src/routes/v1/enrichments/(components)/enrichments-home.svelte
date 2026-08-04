<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { SvelteSet } from 'svelte/reactivity';
	import { fly, scale } from 'svelte/transition';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		CURRENT_USER,
		contactsInEnrichment,
		db,
		enrichmentJobName,
		enrichmentStats,
		formatCount,
		jobLeadsPath,
		relativeTime,
		retryEnrichment,
		type EnrichmentJob,
		type EnrichmentStatus,
		type EnrichmentTarget,
		type EnrichmentType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { sourceGroupsFor, sourceLabel } from '../../(components)/enrichment-sources';
	import { TYPE_OPTIONS } from '../../(components)/enrichment-types';
	import ListIcon from '../../(components)/list-icon.svelte';
	import EnrichmentWizard, { type WizardKind } from './enrichment-wizard.svelte';

	// --- New enrichment CTAs -------------------------------------------------
	// Same starter cards as the Search home. Clicking a card selects it and
	// swaps the history below for the inline wizard ("Upload file" badge
	// preselects the CSV tab). The selection lives in the URL (?kind=…) so
	// deep links and the back button both work.
	const ENRICHMENT_CARDS = [
		{
			kind: 'contact-info',
			icon: 'auto_awesome',
			chip: 'bg-brand-100 text-brand-600',
			// Eyebrow: the same type vocabulary as the Type filter and wizard.
			type: 'Contact enrichment',
			title: 'Find mobile numbers & emails',
			description:
				'Enter names, companies or social URLs, get verified phone numbers, emails and complete B2B profile.',
			// action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			kind: 'reverse-lookup',
			icon: 'person_search',
			chip: 'bg-pink-100 text-pink-500',
			type: 'Reverse email lookup',
			title: 'Lookup people behind emails',
			description:
				'Get the full B2B contact and company profile behind any email — work or personal.',
			// action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			// CRM is a teaser everywhere — never clickable.
			kind: null,
			icon: 'folder_shared',
			chip: 'bg-orange-100 text-orange-500',
			type: 'CRM enrichment',
			title: 'Refresh CRM data',
			description:
				'Enrich stale records in your CRM with the latest contact information and B2B profile data.',
			// action: { icon: 'power', label: 'Connect HubSpot or Salesforce' },
			isNew: true
		}
	];

	function enrichmentHref(kind: string, input: 'manual' | 'csv'): string {
		return `/v1/enrichments?kind=${kind}${input === 'csv' ? '&input=csv' : ''}`;
	}

	// --- Inline wizard, driven by the URL --------------------------------------

	const selectedKind = $derived.by<WizardKind | null>(() => {
		const kind = page.url.searchParams.get('kind');
		return kind === 'contact-info' || kind === 'reverse-lookup' ? kind : null;
	});
	const selectedInputMode = $derived(
		page.url.searchParams.get('input') === 'csv' ? 'csv' : 'manual'
	);
	function closeWizard() {
		goto('/v1/enrichments', { noScroll: true, keepFocus: true });
	}

	// --- Job rows --------------------------------------------------------------

	/** Found-count chips per target, matching the tables' field colors. */
	const FIELD_META: Record<EnrichmentTarget, { icon: string; label: string }> = {
		mobileNumber: { icon: 'custom-phone', label: 'Phone numbers found' },
		workEmail: { icon: 'custom-work_email', label: 'Work emails found' },
		personalEmail: { icon: 'custom-personal_email', label: 'Personal emails found' }
	};

	function foundFor(stats: ReturnType<typeof enrichmentStats>, target: EnrichmentTarget): number {
		if (target === 'mobileNumber') return stats.phoneFound;
		if (target === 'workEmail') return stats.workEmailFound;
		return stats.personalEmailFound;
	}

	// --- Filters — same pills as the history timeline. -------------------------

	const STATUS_OPTIONS: Array<{ value: EnrichmentStatus; label: string }> = [
		{ value: 'completed', label: 'Completed' },
		{ value: 'in-progress', label: 'In progress' },
		{ value: 'failed', label: 'Failed' }
	];

	// Defaults: your own jobs, from the hands-on sources. Integrations
	// (API, Zapier…) are opt-in via the Source pill.
	const ownerFilter = new SvelteSet<string>([CURRENT_USER]);
	const sourceFilter = new SvelteSet<string>(['Manual', 'CSV upload', 'Search', 'HubSpot']);
	const typeFilter = new SvelteSet<EnrichmentType>();
	const statusFilter = new SvelteSet<EnrichmentStatus>();
	/** Selected list ids — {@link NO_LIST} stands for jobs without a list. */
	const listFilter = new SvelteSet<string>();

	/** Sentinel for filtering to jobs that weren't started in any list. */
	const NO_LIST = 'no-list';
	const NO_LIST_LABEL = 'No list';

	const owners = $derived([...new Set(db.enrichments.map((job) => job.createdBy))]);
	// As before, only sources that actually appear on jobs are offered.
	const sourceGroups = $derived(sourceGroupsFor(db.enrichments.map((job) => job.source)));
	// Only lists some job was actually started in — others can't match.
	const jobLists = $derived.by(() => {
		const ids = new Set(db.enrichments.map((job) => job.listId));
		return db.lists.filter((list) => ids.has(list.id));
	});
	const hasUnlistedJobs = $derived(db.enrichments.some((job) => !job.listId));
	const activeFilterCount = $derived(
		ownerFilter.size + listFilter.size + sourceFilter.size + typeFilter.size + statusFilter.size
	);

	function clearFilters() {
		ownerFilter.clear();
		listFilter.clear();
		sourceFilter.clear();
		typeFilter.clear();
		statusFilter.clear();
	}

	/** Pill label: base name, the single selected value, or "Base · n". */
	function pillLabel(base: string, selected: string[]): string {
		if (selected.length === 0) return base;
		if (selected.length === 1) return selected[0];
		return `${base} · ${selected.length}`;
	}

	const filteredJobs = $derived(
		db.enrichments
			.filter(
				(job) =>
					(ownerFilter.size === 0 || ownerFilter.has(job.createdBy)) &&
					(listFilter.size === 0 || listFilter.has(job.listId ?? NO_LIST)) &&
					(sourceFilter.size === 0 || sourceFilter.has(job.source)) &&
					(typeFilter.size === 0 || typeFilter.has(job.type)) &&
					(statusFilter.size === 0 || statusFilter.has(job.status))
			)
			.toSorted((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
	);

	// --- Row actions ------------------------------------------------------------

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
		goto(jobLeadsPath(next));
		toast.success('Enrichment restarted', {
			description: 'The job is running again on the same people.'
		});
	}
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
	<div class="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-12">
		<!-- New enrichment CTAs -->
		<section class="flex flex-col gap-4">
			<header class="flex items-center justify-between gap-2">
				<h1 class="text-xl font-medium text-grey-950">New Enrichment</h1>
				<span class="flex items-center gap-1 text-xs text-grey-600">
					<Icon name="schedule" class="text-[14px] opacity-70" />
					Enrichments are stored 3 months
				</span>
			</header>

			<div class="grid grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					{@const selected = card.kind !== null && card.kind === selectedKind}
					<article
						class={cn(
							'group relative flex min-h-32 flex-col items-start gap-3 rounded-xl border bg-white p-4 shadow-xs transition-[border-color,box-shadow] hover:bg-muted',
							selected
								? 'border-brand-300 shadow-[0px_0px_0px_3px_var(--color-brand-100)]'
								: 'border-border'
						)}
					>
						{#if card.kind}
							<!-- Stretched link: selects the card (or deselects when already active). -->
							<a
								href={selected ? '/v1/enrichments' : enrichmentHref(card.kind, 'manual')}
								data-sveltekit-noscroll
								aria-current={selected ? 'true' : undefined}
								class="absolute inset-0 rounded-xl"
							>
								<span class="sr-only">{card.title}</span>
							</a>
						{/if}
						<span class={cn('flex size-6 items-center justify-center rounded-sm', card.chip)}>
							{#if card.kind && !selected}
								<!-- Hovering a startable card hints at the action. -->
								<Icon name={card.icon} class="text-[18px] group-hover:hidden" />
								<Icon name="add" class="hidden text-[18px] group-hover:block" />
							{:else}
								<Icon name={card.icon} class="text-[18px]" />
							{/if}
						</span>
						{#if selected}
							<span
								class="absolute top-[15px] right-[15px] flex size-4 items-center justify-center rounded-full bg-brand-500 text-white ring-2 ring-brand-200 ring-offset-1"
								in:scale={{ start: 0.6, duration: 150, easing: cubicOut }}
							>
								<Icon name="check" class="text-[14px]" />
							</span>
						{/if}
						{#if card.isNew}
							<span
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-brand-200 bg-brand-50 px-1.5 text-xs font-medium text-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<!-- <span class="text-[11px] font-medium tracking-wide text-grey-500 uppercase">
								{card.type}
							</span> -->
							<h2 class="text-sm font-medium text-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-grey-700">{card.description}</p>
						</div>
					</article>
				{/each}
			</div>
		</section>

		{#if selectedKind}
			<!-- Inline wizard, replacing the history while a card is selected.
			     Not keyed on purpose: switching cards (or the Upload chip) updates
			     the props in place, so everything entered so far is kept. Same
			     container look and width as the history table below; the wizard
			     brings its own header (steps + cancel) and footer bars. -->
			<section
				class="overflow-hidden rounded-xl border border-border bg-white shadow-xs"
				in:fly={{ y: 8, duration: 250, easing: cubicOut }}
			>
				<EnrichmentWizard
					initialKind={selectedKind}
					initialInputMode={selectedInputMode}
					onExit={closeWizard}
					onStarted={(job) => goto(jobLeadsPath(job))}
				/>
			</section>
		{:else}
			<!-- Job history -->
			<section class="flex flex-col gap-4" in:fly={{ y: 8, duration: 250, easing: cubicOut }}>
				<header class="flex items-center justify-between gap-2">
					<h2 class="text-base font-medium text-grey-950">Enrichment history</h2>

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
												'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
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
											listFilter.size > 0 &&
												'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
										)}
									>
										<span class="truncate">
											{pillLabel('List', [
												...jobLists
													.filter((list) => listFilter.has(list.id))
													.map((list) => list.name),
												...(listFilter.has(NO_LIST) ? [NO_LIST_LABEL] : [])
											])}
										</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-56">
								{#each jobLists as list (list.id)}
									<DropdownMenu.CheckboxItem
										checked={listFilter.has(list.id)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) listFilter.add(list.id);
											else listFilter.delete(list.id);
										}}
									>
										<ListIcon icon={list.icon} color={list.color} class="size-5 rounded-[4px]" />
										<span class="truncate">{list.name}</span>
									</DropdownMenu.CheckboxItem>
								{/each}
								{#if hasUnlistedJobs}
									{#if jobLists.length > 0}
										<DropdownMenu.Separator />
									{/if}
									<DropdownMenu.CheckboxItem
										checked={listFilter.has(NO_LIST)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) listFilter.add(NO_LIST);
											else listFilter.delete(NO_LIST);
										}}
									>
										<ListIcon
											icon="folder"
											class="size-5 rounded-[4px] border border-dashed border-grey-400 text-grey-500"
										/>
										{NO_LIST_LABEL}
									</DropdownMenu.CheckboxItem>
								{/if}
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
											sourceFilter.size > 0 &&
												'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
										)}
									>
										<span class="truncate">
											{pillLabel('Source', [...sourceFilter].map(sourceLabel))}
										</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-48">
								{#each sourceGroups as group, index (group.label ?? index)}
									{#if index > 0}
										<DropdownMenu.Separator />
									{/if}
									{#if group.label}
										<DropdownMenu.Label>{group.label}</DropdownMenu.Label>
									{/if}
									{#each group.options as option (option.value)}
										<DropdownMenu.CheckboxItem
											checked={sourceFilter.has(option.value)}
											closeOnSelect={false}
											onCheckedChange={(checked) => {
												if (checked) sourceFilter.add(option.value);
												else sourceFilter.delete(option.value);
											}}
										>
											{option.label}
										</DropdownMenu.CheckboxItem>
									{/each}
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
											'max-w-40 rounded-full',
											typeFilter.size > 0 &&
												'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
										)}
									>
										<span class="truncate">
											{pillLabel(
												'Type',
												TYPE_OPTIONS.filter((option) => typeFilter.has(option.value)).map(
													(option) => option.label
												)
											)}
										</span>
										<Icon name="expand_more" class="text-[14px] opacity-60" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="end" class="w-54">
								{#each TYPE_OPTIONS as option (option.value)}
									<DropdownMenu.CheckboxItem
										checked={typeFilter.has(option.value)}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) typeFilter.add(option.value);
											else typeFilter.delete(option.value);
										}}
									>
										<!-- data-color-lock keeps the item's focus style from recoloring the chip. -->
										<span
											data-color-lock
											class={cn(
												'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
												option.chip
											)}
										>
											<Icon name={option.icon} class="text-[14px]" />
										</span>
										{option.label}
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
												'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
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

				{#if filteredJobs.length === 0}
					<Empty.Root class="rounded-xl border border-border">
						<Empty.Header>
							<Empty.Title class="text-base">
								{db.enrichments.length === 0 ? 'No enrichments yet' : 'No enrichments found'}
							</Empty.Title>
							<Empty.Description class="text-sm">
								{db.enrichments.length === 0
									? 'Start one with the cards above.'
									: 'Adjust your filters to see enrichment jobs.'}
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
						class="flex flex-col divide-y divide-grey-100 rounded-xl border border-border bg-white shadow-xs"
					>
						{#each filteredJobs as job (job.id)}
							{@const stats = enrichmentStats(job)}
							{@const jobList = db.lists.find((list) => list.id === job.listId)}
							<article class="relative flex h-14 items-center gap-3 px-4 hover:bg-muted/50">
								<!-- Stretched link: the whole row opens the job's people in Leads. -->
								<a href={jobLeadsPath(job)} class="absolute inset-0">
									<span class="sr-only">Open {enrichmentJobName(job)} in Leads</span>
								</a>

								{#if jobList}
									<ListIcon
										icon={jobList.icon}
										color={jobList.color}
										class="size-5 rounded-[4px]"
									/>
								{:else}
									<!-- Same "no list" placeholder as the Add to list dropdown. -->
									<ListIcon
										icon="folder"
										class="size-5 rounded-[4px] border border-dashed border-grey-400 text-grey-500"
									/>
								{/if}

								<span class="flex min-w-0 flex-1 items-center gap-1.5">
									<!-- Breadcrumb title: the list the job was started in, then the job. -->
									{#if jobList}
										<span
											class="max-w-36 shrink-0 truncate text-sm font-medium text-grey-600"
											title="Started in {jobList.name}"
										>
											{jobList.name}
										</span>
										<Icon name="chevron_right" class="shrink-0 text-[14px] text-grey-500" />
									{/if}
									<span class="truncate text-sm font-medium text-grey-950">
										{enrichmentJobName(job)}
									</span>
									<span class="ml-0.5 shrink-0 text-xs text-grey-500">
										{relativeTime(job.createdAt)} · {job.createdBy.split(' ')[0]}
									</span>
								</span>

								<span class="flex shrink-0 items-center gap-1.5">
									<span
										class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
										title="People in this enrichment"
									>
										<Icon name="group" class="text-[14px] text-grey-600 opacity-60" />
										<span class="text-xs font-medium text-grey-700 tabular-nums">
											{formatCount(stats.total)}
										</span>
									</span>
									{#each job.targets as target (target)}
										<span
											class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
											title={FIELD_META[target].label}
										>
											<Icon name={FIELD_META[target].icon} class="text-[12px]" />
											<span class="text-xs font-medium text-grey-700 tabular-nums">
												{formatCount(foundFor(stats, target))}
											</span>
										</span>
									{/each}
								</span>

								<span class="flex w-28 shrink-0 justify-end">
									{#if job.status === 'in-progress'}
										<Badge variant="purple" class="pl-1.5">
											<Spinner class="size-3.5 text-primary" />
											{stats.processed}/{stats.total}
										</Badge>
									{:else if job.status === 'failed'}
										<Badge variant="red" class="pl-1.5">
											<Icon name="error" class="text-sm text-red-400" />
											Failed
										</Badge>
									{:else}
										<Badge variant="green" class="pl-1.5">
											<Icon name="check_circle" class="text-sm text-green-500" />
											Finished
										</Badge>
									{/if}
								</span>

								<DropdownMenu.Root>
									<DropdownMenu.Trigger>
										{#snippet child({ props })}
											<Button
												{...props}
												variant="ghost"
												size="icon-sm"
												class="relative z-10 shrink-0"
												aria-label="Job actions"
											>
												<Icon name="more_vert" class="text-[16px] text-grey-600" />
											</Button>
										{/snippet}
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="end" class="w-44">
										<DropdownMenu.Item onclick={() => goto(jobLeadsPath(job))}>
											<Icon name="table_view" class="text-grey-600" />
											View enrichment
										</DropdownMenu.Item>
										<DropdownMenu.Item
											disabled={job.status !== 'completed'}
											onclick={() => downloadCsv(job)}
										>
											<Icon name="download" class="text-grey-600" />
											Download CSV
										</DropdownMenu.Item>
										{#if job.status === 'failed'}
											<DropdownMenu.Item onclick={() => retry(job)}>
												<Icon name="play_arrow" class="text-grey-600" />
												Retry
											</DropdownMenu.Item>
										{/if}
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</article>
						{/each}
					</div>
				{/if}
			</section>
		{/if}
	</div>
</div>

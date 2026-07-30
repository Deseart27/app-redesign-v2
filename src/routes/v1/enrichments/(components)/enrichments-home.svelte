<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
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
		relativeTime,
		retryEnrichment,
		type EnrichmentJob,
		type EnrichmentStatus,
		type EnrichmentTarget,
		type EnrichmentType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';

	/** Jobs live at their own URL — opening one is a navigation. */
	function openJob(jobId: string) {
		goto(`/v1/enrichments/${jobId}`);
	}

	// --- New enrichment CTAs -------------------------------------------------
	// Same starter cards as the Search home (whole card → manual input,
	// "Upload file" badge → CSV input).
	const ENRICHMENT_CARDS = [
		{
			kind: 'contact-info',
			icon: 'auto_awesome',
			chip: 'bg-brand-100 text-brand-600',
			title: 'Find mobile numbers & emails',
			description:
				'Enter names, companies or social URLs, get verified phone numbers, emails and complete B2B profile.',
			action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			kind: 'reverse-lookup',
			icon: 'person_search',
			chip: 'bg-pink-100 text-pink-500',
			title: 'Lookup people behind emails',
			description:
				'Get the full B2B contact and company profile behind any email — work or personal.',
			action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			// CRM is a teaser everywhere — never clickable.
			kind: null,
			icon: 'folder_shared',
			chip: 'bg-orange-100 text-orange-500',
			title: 'Refresh CRM data',
			description:
				'Enrich stale records in your CRM with the latest contact information and B2B profile data.',
			action: { icon: 'power', label: 'Connect HubSpot or Salesforce' },
			isNew: true
		}
	];

	function enrichmentHref(kind: string, input: 'manual' | 'csv'): string {
		return `/v1/enrichments/new?kind=${kind}${input === 'csv' ? '&input=csv' : ''}`;
	}

	// --- Job rows --------------------------------------------------------------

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

	const TYPE_OPTIONS: Array<{ value: EnrichmentType; label: string }> = [
		{ value: 'contact-info', label: 'Contact info' },
		{ value: 'reverse-lookup', label: 'Reverse lookup' },
		{ value: 'crm', label: 'CRM sync' }
	];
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

	const owners = $derived([...new Set(db.enrichments.map((job) => job.createdBy))]);
	const sources = $derived([...new Set(db.enrichments.map((job) => job.source))]);
	const activeFilterCount = $derived(
		ownerFilter.size + sourceFilter.size + typeFilter.size + statusFilter.size
	);

	function clearFilters() {
		ownerFilter.clear();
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
		const headers = ['Name', 'Company', 'Job title', 'Mobile number', 'Work email', 'Personal email'];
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
		openJob(next.id);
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
					Contacts are stored 3 months
				</span>
			</header>

			<div class="grid grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					<article
						class="group relative flex min-h-32 flex-col items-start gap-3 rounded-xl border border-grey-200 bg-white p-4 shadow-xs hover:bg-muted"
					>
						{#if card.kind}
							<!-- Stretched link: the whole card starts the manual flow. -->
							<a href={enrichmentHref(card.kind, 'manual')} class="absolute inset-0 rounded-xl">
								<span class="sr-only">{card.title}</span>
							</a>
						{/if}
						<span class={cn('flex size-6 items-center justify-center rounded-sm', card.chip)}>
							{#if card.kind}
								<!-- Hovering a startable card hints at the action. -->
								<Icon name={card.icon} class="text-[18px] group-hover:hidden" />
								<Icon name="add" class="hidden text-[18px] group-hover:block" />
							{:else}
								<Icon name={card.icon} class="text-[18px]" />
							{/if}
						</span>
						{#if card.isNew}
							<span
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-brand-200 bg-brand-50 px-1.5 text-xs font-medium text-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<h2 class="text-sm font-medium text-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-grey-700">{card.description}</p>
						</div>
						{#if card.kind}
							<a
								href={enrichmentHref(card.kind, 'csv')}
								class="relative z-10 mt-auto flex h-6 items-center gap-0 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name={card.action.icon} class="text-[14px] text-grey-600" />
								</span>
								<span class="text-xs font-medium text-grey-950">{card.action.label}</span>
							</a>
						{:else}
							<button
								type="button"
								class="mt-auto flex h-6 items-center gap-0 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name={card.action.icon} class="text-[14px] text-grey-600" />
								</span>
								<span class="text-xs font-medium text-grey-950">{card.action.label}</span>
							</button>
						{/if}
					</article>
				{/each}
			</div>
		</section>

		<!-- Job history -->
		<section class="flex flex-col gap-4">
			<header class="flex items-center justify-between gap-2">
				<h2 class="text-base font-medium text-grey-950">Your enrichments</h2>

				<div class="flex flex-wrap items-center gap-1.5">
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
										sourceFilter.size > 0 &&
											'border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 hover:text-brand-700'
									)}
								>
									<span class="truncate">{pillLabel('Source', [...sourceFilter])}</span>
									<Icon name="expand_more" class="text-[14px] opacity-60" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-48">
							{#each sources as source (source)}
								<DropdownMenu.CheckboxItem
									checked={sourceFilter.has(source)}
									closeOnSelect={false}
									onCheckedChange={(checked) => {
										if (checked) sourceFilter.add(source);
										else sourceFilter.delete(source);
									}}
								>
									{source}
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
						<DropdownMenu.Content align="end" class="w-44">
							{#each TYPE_OPTIONS as option (option.value)}
								<DropdownMenu.CheckboxItem
									checked={typeFilter.has(option.value)}
									closeOnSelect={false}
									onCheckedChange={(checked) => {
										if (checked) typeFilter.add(option.value);
										else typeFilter.delete(option.value);
									}}
								>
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
				<Empty.Root class="rounded-xl border border-grey-200">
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
					class="flex flex-col divide-y divide-grey-100 rounded-xl border border-grey-200 bg-white shadow-xs"
				>
					{#each filteredJobs as job (job.id)}
						{@const stats = enrichmentStats(job)}
						<article class="relative flex h-14 items-center gap-3 px-4 hover:bg-muted/50">
							<!-- Stretched button: the whole row opens the job's table. -->
							<a href={`/v1/enrichments/${job.id}`} class="absolute inset-0">
								<span class="sr-only">Open {enrichmentJobName(job)}</span>
							</a>

							<span
								class={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
									sourceMeta(job.source).chip
								)}
							>
								<Icon name={sourceMeta(job.source).icon} class="text-[13px]" />
							</span>

							<span class="flex min-w-0 flex-1 items-baseline gap-2">
								<span class="truncate text-sm font-medium text-grey-950">
									{enrichmentJobName(job)}
								</span>
								<span class="shrink-0 text-xs text-grey-500">
									{relativeTime(job.createdAt)} · {job.createdBy.split(' ')[0]}
								</span>
							</span>

							<span class="flex shrink-0 items-center gap-1.5">
								<span
									class="flex h-5 items-center gap-0.5 rounded-full border border-grey-200 bg-white px-1.5"
									title="People in this enrichment"
								>
									<Icon name="group" class="text-[14px] text-grey-600 opacity-60" />
									<span class="text-xs font-medium text-grey-700 tabular-nums">
										{formatCount(stats.total)}
									</span>
								</span>
								{#each job.targets as target (target)}
									<span
										class="flex h-5 items-center gap-0.5 rounded-full border border-grey-200 bg-white px-1.5"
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
										Done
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
									<DropdownMenu.Item onclick={() => openJob(job.id)}>
										<Icon name="table_view" class="text-grey-600" />
										Open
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
	</div>
</div>

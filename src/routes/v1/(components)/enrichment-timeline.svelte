<script lang="ts">
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { jobUpdatedAt, type EnrichmentJob } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { EnrichmentFilters, STATUS_OPTIONS } from './enrichment-filters.svelte';
	import EnrichmentJobList from './enrichment-job-list.svelte';
	import { sourceGroupsFor, sourceLabel } from './enrichment-sources';
	import { TYPE_OPTIONS } from './enrichment-types';
	import { enrichmentUi } from './enrichments-state.svelte';

	let {
		jobs,
		// Callers can lift the filter state out (e.g. into a header button)
		// and hide the inline pill row.
		filters = new EnrichmentFilters(),
		showFilterBar = true,
		class: className
	}: {
		jobs: EnrichmentJob[];
		filters?: EnrichmentFilters;
		showFilterBar?: boolean;
		class?: string;
	} = $props();

	// --- Filters ------------------------------------------------------------

	const owners = $derived([...new Set(jobs.map((job) => job.createdBy))]);
	const sourceGroups = $derived(sourceGroupsFor(jobs.map((job) => job.source)));
	const activeFilterCount = $derived(filters.activeCount);

	function clearFilters() {
		filters.clear();
	}

	/** Pill label: base name, the single selected value, or "Base · n". */
	function pillLabel(base: string, selected: string[]): string {
		if (selected.length === 0) return base;
		if (selected.length === 1) return selected[0];
		return `${base} · ${selected.length}`;
	}

	const filteredJobs = $derived(
		filters
			.apply(jobs)
			.toSorted((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime())
	);

	// A job hidden by the pills shouldn't silently keep filtering the table.
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (jobId && activeFilterCount > 0 && !filteredJobs.some((job) => job.id === jobId)) {
			enrichmentUi.selectedJobId = null;
		}
	});

	// --- Date grouping --------------------------------------------------------
	// Tiered buckets: Today, Yesterday, one group per day for the rest of the
	// last week, "Earlier this month", then one group per older month.

	const DAY_MS = 86_400_000;

	function startOfDay(date: Date): number {
		return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
	}

	function ordinal(day: number): string {
		if (day >= 11 && day <= 13) return `${day}th`;
		const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] ?? 'th';
		return `${day}${suffix}`;
	}

	function groupFor(iso: string): { key: string; label: string } {
		const date = new Date(iso);
		const now = new Date();
		const diffDays = Math.floor((startOfDay(now) - startOfDay(date)) / DAY_MS);
		if (diffDays <= 0) return { key: 'today', label: 'Today' };
		if (diffDays === 1) return { key: 'yesterday', label: 'Yesterday' };
		if (diffDays < 7) {
			const weekday = date.toLocaleDateString('en-US', { weekday: 'long' });
			const month = date.toLocaleDateString('en-US', { month: 'long' });
			return {
				key: `day-${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
				label: `${weekday}, ${month} ${ordinal(date.getDate())}`
			};
		}
		if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()) {
			return { key: 'this-month', label: 'Earlier this month' };
		}
		const month = date.toLocaleDateString('en-US', { month: 'long' });
		return {
			key: `month-${date.getFullYear()}-${date.getMonth()}`,
			label: date.getFullYear() === now.getFullYear() ? month : `${month} ${date.getFullYear()}`
		};
	}

	interface TimelineGroup {
		key: string;
		label: string;
		jobs: EnrichmentJob[];
	}

	// filteredJobs is newest-first, so equal keys are always adjacent.
	const groups = $derived.by(() => {
		const result: TimelineGroup[] = [];
		for (const job of filteredJobs) {
			const { key, label } = groupFor(jobUpdatedAt(job));
			const last = result.at(-1);
			if (last?.key === key) last.jobs.push(job);
			else result.push({ key, label, jobs: [job] });
		}
		return result;
	});

	// --- Collapse state -------------------------------------------------------
	// All groups start open; user toggles are remembered per group for the
	// session. Long groups only show the first few jobs until "Show more".

	const openOverrides = new SvelteMap<string, boolean>();

	function isOpen(key: string): boolean {
		return openOverrides.get(key) ?? true;
	}

	const VISIBLE_JOBS = 5;
	const expandedGroups = new SvelteSet<string>();

	// The selected job should never hide behind a collapsed group or a
	// "Show more" cutoff — reveal it whenever the selection changes (the
	// user can re-collapse).
	$effect(() => {
		const jobId = enrichmentUi.selectedJobId;
		if (!jobId) return;
		const group = groups.find(({ jobs }) => jobs.some((job) => job.id === jobId));
		if (!group) return;
		if (!isOpen(group.key)) openOverrides.set(group.key, true);
		if (group.jobs.findIndex((job) => job.id === jobId) >= VISIBLE_JOBS) {
			expandedGroups.add(group.key);
		}
	});
</script>

<section class={cn('flex flex-col px-2 py-4', className)}>
	{#if jobs.length === 0}
		<p class="px-2.5 py-4 text-center text-sm text-fe-grey-600">
			No one in this list has been enriched yet.
		</p>
	{:else}
		{#if showFilterBar}
			<div class="flex flex-wrap items-center gap-1.5 px-0.5 pb-3">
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
									filters.owner.size > 0 &&
										'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
								)}
							>
								<span class="truncate">{pillLabel('Owner', [...filters.owner])}</span>
								<Icon name="expand_more" class="text-[14px] opacity-60" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" class="w-54">
						{#each owners as owner (owner)}
							<DropdownMenu.CheckboxItem
								checked={filters.owner.has(owner)}
								closeOnSelect={false}
								onCheckedChange={(checked) => {
									if (checked) filters.owner.add(owner);
									else filters.owner.delete(owner);
								}}
							>
								{owner}
							</DropdownMenu.CheckboxItem>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>

				<!-- <DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="outline"
							size="xs"
							class={cn(
								'max-w-40 rounded-full',
								filters.type.size > 0 &&
									'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
							)}
						>
							<span class="truncate">
								{pillLabel(
									'Type',
									TYPE_OPTIONS.filter((option) => filters.type.has(option.value)).map(
										(option) => option.label
									)
								)}
							</span>
							<Icon name="expand_more" class="text-[14px] opacity-60" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-54">
					{#each TYPE_OPTIONS as option (option.value)}
						<DropdownMenu.CheckboxItem
							checked={filters.type.has(option.value)}
							closeOnSelect={false}
							onCheckedChange={(checked) => {
								if (checked) filters.type.add(option.value);
								else filters.type.delete(option.value);
							}}
						>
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
								filters.source.size > 0 &&
									'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
							)}
						>
							<span class="truncate">
								{pillLabel('Source', [...filters.source].map(sourceLabel))}
							</span>
							<Icon name="expand_more" class="text-[14px] opacity-60" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="w-54">
					{#each sourceGroups as group, index (group.label ?? index)}
						{#if index > 0}
							<DropdownMenu.Separator />
						{/if}
						{#if group.label}
							<DropdownMenu.Label>{group.label}</DropdownMenu.Label>
						{/if}
						{#each group.options as option (option.value)}
							<DropdownMenu.CheckboxItem
								checked={filters.source.has(option.value)}
								closeOnSelect={false}
								onCheckedChange={(checked) => {
									if (checked) filters.source.add(option.value);
									else filters.source.delete(option.value);
								}}
							>
								{option.label}
							</DropdownMenu.CheckboxItem>
						{/each}
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root> -->

				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="outline"
								size="xs"
								class={cn(
									'max-w-36 rounded-full',
									filters.status.size > 0 &&
										'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
								)}
							>
								<span class="truncate">
									{pillLabel(
										'Status',
										STATUS_OPTIONS.filter((option) => filters.status.has(option.value)).map(
											(option) => option.label
										)
									)}
								</span>
								<Icon name="expand_more" class="text-[14px] opacity-60" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="start" class="w-40">
						{#each STATUS_OPTIONS as option (option.value)}
							<DropdownMenu.CheckboxItem
								checked={filters.status.has(option.value)}
								closeOnSelect={false}
								onCheckedChange={(checked) => {
									if (checked) filters.status.add(option.value);
									else filters.status.delete(option.value);
								}}
							>
								{option.label}
							</DropdownMenu.CheckboxItem>
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>

				<!-- {#if activeFilterCount > 0}
				<Button
					variant="ghost"
					size="icon-sm"
					class="size-6 rounded-full"
					aria-label="Clear filters"
					onclick={clearFilters}
				>
					<Icon name="filter_list_off" class="text-[14px] text-fe-grey-600" />
				</Button>
			{/if} -->
			</div>
		{/if}

		{#if filteredJobs.length === 0}
			<Empty.Root>
				<Empty.Header>
					<Empty.Title class="text-base">No enrichments found</Empty.Title>
					<Empty.Description class="text-sm">
						Adjust your filters to see enrichment jobs.
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button variant="outline" size="xs" onclick={clearFilters}>
						<Icon name="filter_list_off" class="text-[16px] opacity-60" />
						Clear filters
					</Button>
				</Empty.Content>
			</Empty.Root>
		{:else}
			<div class="relative">
				<!-- The rail runs through the header and row icon chips, which sit
				     on top of it — their centers are all 20px from the left. -->
				<div
					class="absolute top-4.5 bottom-6.5 left-[19.5px] w-px bg-fe-grey-200"
					aria-hidden="true"
				></div>

				{#each groups as group (group.key)}
					{@const open = isOpen(group.key)}
					<div class="relative flex flex-col">
						<button
							type="button"
							class="group flex h-9 shrink-0 items-center gap-3 rounded-lg px-2.5 text-left"
							aria-expanded={open}
							onclick={() => openOverrides.set(group.key, !open)}
						>
							<span
								class="flex size-5 shrink-0 items-center justify-center rounded-full bg-fe-grey-100 ring-2 ring-white"
							>
								<Icon name="calendar_today" class="text-[12px] text-fe-grey-500" />
							</span>
							<span
								class="min-w-0 flex-1 truncate text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
							>
								{group.label}
							</span>
							{#if !open}
								<span
									class="flex h-5 shrink-0 items-center rounded-full border border-border bg-white px-1.5 text-xs font-medium text-fe-grey-600 tabular-nums"
								>
									{group.jobs.length}
									{group.jobs.length === 1 ? 'job' : 'jobs'}
								</span>
							{/if}
							<Icon
								name="expand_more"
								class={cn(
									'shrink-0 text-[16px] text-fe-grey-400 transition-transform group-hover:text-fe-grey-600',
									open && 'rotate-180'
								)}
							/>
						</button>

						{#if open}
							{@const expanded = expandedGroups.has(group.key)}
							{@const hiddenCount = group.jobs.length - VISIBLE_JOBS}
							<EnrichmentJobList jobs={expanded ? group.jobs : group.jobs.slice(0, VISIBLE_JOBS)} />
							{#if hiddenCount > 0}
								<button
									type="button"
									class="mb-0.5 flex h-8 shrink-0 items-center gap-3 rounded-lg px-2.5 text-left text-xs font-medium text-fe-grey-600 transition-colors hover:text-fe-grey-900"
									onclick={() => {
										if (expanded) expandedGroups.delete(group.key);
										else expandedGroups.add(group.key);
									}}
								>
									<span
										class="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-white"
									>
										<Icon name={expanded ? 'remove' : 'add'} class="text-[12px] text-fe-grey-500" />
									</span>
									{expanded ? 'Show less' : `Show ${hiddenCount} more`}
								</button>
							{/if}
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</section>

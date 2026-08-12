<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { SvelteSet } from 'svelte/reactivity';
	import { scale } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		CURRENT_USER,
		db,
		enrichmentJobName,
		jobUpdatedAt,
		type EnrichmentJob,
		type EnrichmentStatus,
		type EnrichmentType
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { sourceGroupsFor, sourceLabel, sourceMeta } from '../../(components)/enrichment-sources';
	import { jobMatchesType, TYPE_OPTIONS } from '../../(components)/enrichment-types';
	import ListIcon from '../../(components)/list-icon.svelte';
	import {
		CARD_ACTIONS,
		ENRICHMENT_CARDS,
		enrichmentHref,
		newEnrichmentEntryHref
	} from '../../(components)/new-enrichment-dialog.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import EnrichmentJobRow from './enrichment-job-row.svelte';

	// --- Search ---------------------------------------------------------------
	let searchQuery = $state('');

	// --- New enrichment CTAs -------------------------------------------------
	// Same starter cards as the dialog's sidebar. In the dialog flow, clicking
	// a card opens the layout-level wizard dialog by setting ?kind=… in the
	// URL, so deep links and the back button both work; the card mirrors the
	// selection while the dialog is open. In the inline flow, cards navigate
	// to the per-type wizard pages instead (via the shared enrichmentHref).
	const selectedKind = $derived(page.url.searchParams.get('kind'));

	// Inline flow: old ?kind deep links (dialog-style) forward to the
	// per-type wizard page instead of opening a dialog.
	$effect(() => {
		if (prototypeSettings.enrichmentFlow !== 'inline' || !selectedKind) return;
		if (!ENRICHMENT_CARDS.some((card) => card.kind === selectedKind)) return;
		const csv = page.url.searchParams.get('input') === 'csv';
		goto(`/v1/enrichments/new/${selectedKind}${csv ? '?input=csv' : ''}`, { replaceState: true });
	});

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

	/** Check if a job matches the current search query (job name or list name). */
	function matchesSearch(job: EnrichmentJob): boolean {
		if (!searchQuery.trim()) return true;
		const query = searchQuery.trim().toLowerCase();
		const jobName = enrichmentJobName(job).toLowerCase();
		if (jobName.includes(query)) return true;
		if (job.listId) {
			const list = db.lists.find((l) => l.id === job.listId);
			if (list && list.name.toLowerCase().includes(query)) return true;
		}
		return false;
	}

	const filteredJobs = $derived(
		db.enrichments
			.filter(
				(job) =>
					matchesSearch(job) &&
					(ownerFilter.size === 0 || ownerFilter.has(job.createdBy)) &&
					(listFilter.size === 0 || listFilter.has(job.listId ?? NO_LIST)) &&
					(sourceFilter.size === 0 || sourceFilter.has(job.source)) &&
					(typeFilter.size === 0 || [...typeFilter].some((type) => jobMatchesType(job, type))) &&
					(statusFilter.size === 0 || statusFilter.has(job.status))
			)
			.toSorted((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime())
	);

	// Flat list — no automation grouping here. Automation management
	// lives on the CRM Enrichments page; this is a simple job history.
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
	<div class="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-12">
		<!-- New enrichment CTAs -->
		<section class="flex flex-col gap-4">
			<header class="flex items-center justify-between gap-2">
				<h1 class="text-xl font-medium text-fe-grey-950">Enrichments</h1>
				<span class="flex items-center gap-1 text-xs text-fe-grey-600">
					<Icon name="schedule" class="text-[14px] opacity-70" />
					Enrichments are stored 3 months
				</span>
			</header>

			<div class="grid grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					{@const selected = card.kind !== null && card.kind === selectedKind}
					{@const action = CARD_ACTIONS[card.kind]}
					<article
						class={cn(
							'group relative flex min-h-32 flex-col items-start gap-3 rounded-xl border bg-white p-4 shadow-xs transition-[border-color,box-shadow] hover:bg-muted',
							selected
								? 'border-fe-brand-300 shadow-[0px_0px_0px_3px_var(--color-fe-brand-100)]'
								: 'border-border'
						)}
					>
						{#if card.kind}
							<!-- Stretched link: opens the wizard dialog on this type (or
							     deselects when already active). -->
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
								class="absolute top-[15px] right-[15px] flex size-4 items-center justify-center rounded-full bg-fe-brand-500 text-white ring-2 ring-fe-brand-200 ring-offset-1"
								in:scale={{ start: 0.6, duration: 150, easing: cubicOut }}
							>
								<Icon name="check" class="text-[14px]" />
							</span>
						{/if}
						{#if card.isNew && !selected}
							<span
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-fe-brand-200 bg-fe-brand-50 px-1.5 text-xs font-medium text-fe-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<!-- <span class="text-[11px] font-medium tracking-wide text-fe-grey-500 uppercase">
								{card.type}
							</span> -->
							<h2 class="text-sm font-medium text-fe-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-fe-grey-700">{card.description}</p>
						</div>
						<!-- Footer action chip, same as the Search home cards — above
						     the stretched link so it stays clickable on its own. -->
						<a
							href={enrichmentHref(card.kind, action.input)}
							data-sveltekit-noscroll
							class="relative z-10 mt-auto flex h-6 items-center gap-0 rounded-full border border-border bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-fe-grey-50"
						>
							<span class="flex size-5 items-center justify-center">
								<Icon name={action.icon} class="text-[14px] text-fe-grey-600" />
							</span>
							<span class="text-xs font-medium text-fe-grey-950">{action.label}</span>
						</a>
					</article>
				{/each}
			</div>
		</section>

		<!-- Job history -->
		<section class="flex flex-col gap-4">
			<header class="flex flex-col gap-3">
				<div class="flex items-center justify-between gap-2">
					<h2 class="text-base font-medium text-fe-grey-950">Enrichment history</h2>
				</div>

				<!-- Search bar -->
				<div class="relative">
					<Icon name="search" class="absolute top-1/2 left-3 -translate-y-1/2 text-[16px] text-fe-grey-500" />
					<input
						type="text"
						placeholder="Search enrichments..."
						bind:value={searchQuery}
						class="h-9 w-full rounded-lg border border-border bg-white pr-3 pl-9 text-sm text-fe-grey-900 shadow-2xs outline-none placeholder:text-fe-grey-500 focus:border-ring focus:ring-3 focus:ring-ring/50"
					/>
					{#if searchQuery}
						<button
							type="button"
							class="absolute top-1/2 right-2.5 -translate-y-1/2 flex size-4 items-center justify-center rounded-full bg-fe-grey-200 text-fe-grey-600 hover:bg-fe-grey-300"
							onclick={() => (searchQuery = '')}
						>
							<Icon name="close" class="text-[12px]" />
						</button>
					{/if}
				</div>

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
										listFilter.size > 0 &&
											'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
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
										class="size-5 rounded-[4px] border border-dashed border-fe-grey-400 text-fe-grey-500"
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
											'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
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
									{@const checked = sourceFilter.has(option.value)}
									<DropdownMenu.CheckboxItem
										{checked}
										closeOnSelect={false}
										onCheckedChange={(checked) => {
											if (checked) sourceFilter.add(option.value);
											else sourceFilter.delete(option.value);
										}}
									>
										<!-- data-color-lock keeps the item's focus style from recoloring
										     the chip; unselected sources sit greyed until picked, like the
										     enrichment-data fields in the wizard. -->
										<span
											data-color-lock
											class={cn(
												'flex size-5 shrink-0 items-center justify-center rounded-[4px] transition-all',
												sourceMeta(option.value).chip,
												!checked && 'opacity-40 grayscale'
											)}
										>
											<Icon name={sourceMeta(option.value).icon} class="text-[14px]" />
										</span>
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
											'border-fe-brand-200 bg-fe-brand-50 text-fe-brand-700 hover:bg-fe-brand-100 hover:text-fe-brand-700'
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
					class="flex flex-col divide-y divide-fe-grey-100 rounded-xl border border-border bg-white shadow-xs"
				>
					{#each filteredJobs as job (job.id)}
						<EnrichmentJobRow {job} />
					{/each}
				</div>
			{/if}
		</section>
	</div>
</div>

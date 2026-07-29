<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		CURRENT_USER,
		db,
		type EnrichmentStatus,
		type EnrichmentType
	} from '$lib/data/contacts.svelte';
	import EnrichmentJobList from '../../(components)/enrichment-job-list.svelte';

	// Aligned with the job names: "{Source} enrichment" / "{Source} reverse lookup".
	const TYPE_LABELS: Record<EnrichmentType, string> = {
		'contact-info': 'Lead enrichment',
		'reverse-lookup': 'Reverse lookup',
		crm: 'CRM enrichment'
	};
	const STATUS_LABELS: Record<EnrichmentStatus, string> = {
		completed: 'Completed',
		'in-progress': 'In progress',
		failed: 'Failed'
	};

	// Newest first — the page shows every job in the workspace.
	const jobs = $derived(
		[...db.enrichments].sort(
			(a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
		)
	);

	// Filters — same dropdown system as the Lists sidebar in Leads.
	const ownerFilter = new SvelteSet<string>();
	const sourceFilter = new SvelteSet<string>();
	let typeFilter = $state('');
	let statusFilter = $state('');

	const owners = $derived([...new Set(jobs.map((job) => job.createdBy))]);
	const sources = $derived([...new Set(jobs.map((job) => job.source))]);
	const activeFilterCount = $derived(
		(ownerFilter.size > 0 ? 1 : 0) +
			(sourceFilter.size > 0 ? 1 : 0) +
			(typeFilter ? 1 : 0) +
			(statusFilter ? 1 : 0)
	);

	function clearFilters() {
		ownerFilter.clear();
		sourceFilter.clear();
		typeFilter = '';
		statusFilter = '';
	}

	const visibleJobs = $derived(
		jobs.filter(
			(job) =>
				(ownerFilter.size === 0 || ownerFilter.has(job.createdBy)) &&
				(sourceFilter.size === 0 || sourceFilter.has(job.source)) &&
				(typeFilter === '' || job.type === typeFilter) &&
				(statusFilter === '' || job.status === statusFilter)
		)
	);
</script>

<!-- Width and right divider come from the resizable pane wrapping this. -->
<aside class="flex w-full min-w-0 flex-col">
	<div class="flex h-14 shrink-0 items-center gap-2 border-b border-grey-200 px-3">
		<Icon name="history" class="text-grey-600" />
		<h2 class="text-sm font-medium text-grey-900">Enrichment history</h2>

		{#if jobs.length > 0}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button
							variant="ghost"
							size="icon-sm"
							class="relative ml-auto"
							aria-label="Filter enrichments"
							{...props}
						>
							<Icon name="filter_list" class="text-[16px] text-grey-600" />
							{#if activeFilterCount > 0}
								<span
									class="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-brand-600 text-[9px] font-semibold text-white"
								>
									{activeFilterCount}
								</span>
							{/if}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-48">
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="person" class="text-grey-600" />
							Owner
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44">
							{#each owners as owner (owner)}
								<DropdownMenu.CheckboxItem
									checked={ownerFilter.has(owner)}
									closeOnSelect={false}
									onCheckedChange={(checked) => {
										if (checked) ownerFilter.add(owner);
										else ownerFilter.delete(owner);
									}}
								>
									{owner === CURRENT_USER ? `${owner} (you)` : owner}
								</DropdownMenu.CheckboxItem>
							{/each}
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="upload_file" class="text-grey-600" />
							Source
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44">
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
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="category" class="text-grey-600" />
							Type
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44">
							<DropdownMenu.RadioGroup bind:value={typeFilter}>
								{#each Object.entries(TYPE_LABELS) as [value, label] (value)}
									<DropdownMenu.RadioItem {value} closeOnSelect={false}>
										{label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								disabled={!typeFilter}
								closeOnSelect={false}
								onclick={() => (typeFilter = '')}
							>
								Any type
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger>
							<Icon name="flag" class="text-grey-600" />
							Status
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-44">
							<DropdownMenu.RadioGroup bind:value={statusFilter}>
								{#each Object.entries(STATUS_LABELS) as [value, label] (value)}
									<DropdownMenu.RadioItem {value} closeOnSelect={false}>
										{label}
									</DropdownMenu.RadioItem>
								{/each}
							</DropdownMenu.RadioGroup>
							<DropdownMenu.Separator />
							<DropdownMenu.Item
								disabled={!statusFilter}
								closeOnSelect={false}
								onclick={() => (statusFilter = '')}
							>
								Any status
							</DropdownMenu.Item>
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Separator />
					<DropdownMenu.Item disabled={activeFilterCount === 0} onclick={clearFilters}>
						<Icon name="filter_list_off" class="text-grey-600" />
						Clear filters
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}
	</div>

	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<section class="flex flex-col p-3">
			{#if visibleJobs.length === 0}
				<div class="flex flex-col items-center gap-3 p-2.5 py-4">
					<p class="text-center text-sm text-grey-600">No enrichments match these filters.</p>
					<Button variant="outline" size="xs" onclick={clearFilters}>
						<Icon name="filter_list_off" class="text-[16px] opacity-60" />
						Clear filters
					</Button>
				</div>
			{/if}
			<EnrichmentJobList jobs={visibleJobs} />
		</section>
	</div>
</aside>

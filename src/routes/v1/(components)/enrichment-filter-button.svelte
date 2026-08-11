<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { CURRENT_USER, db, type EnrichmentJob } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import {
		NO_LIST,
		NO_LIST_LABEL,
		STATUS_OPTIONS,
		type EnrichmentFilters
	} from './enrichment-filters.svelte';
	import { sourceGroupsFor, sourceMeta } from './enrichment-sources';
	import { TYPE_OPTIONS } from './enrichment-types';
	import ListIcon from './list-icon.svelte';

	let { jobs, filters }: { jobs: EnrichmentJob[]; filters: EnrichmentFilters } = $props();

	const owners = $derived([...new Set(jobs.map((job) => job.createdBy))]);
	// Only options that actually appear on jobs are offered — others can't match.
	const sourceGroups = $derived(sourceGroupsFor(jobs.map((job) => job.source)));
	const jobLists = $derived.by(() => {
		const ids = new Set(jobs.map((job) => job.listId));
		return db.lists.filter((list) => ids.has(list.id));
	});
	const hasUnlistedJobs = $derived(jobs.some((job) => !job.listId));

	// Badge counts filter groups in use, same as the lists sidebar.
	const activeGroups = $derived(
		[filters.owner, filters.list, filters.source, filters.type, filters.status].filter(
			(set) => set.size > 0
		).length
	);
</script>

<!-- Compact alternative to the timeline's inline pill row: one icon button
     holding every filter, meant for tight spots like the sidebar header.
     Same design as the lists sidebar's filter dropdown. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				variant="ghost"
				size="icon-sm"
				class="relative"
				aria-label="Filter enrichments"
				{...props}
			>
				<Icon name="filter_list" class="text-[16px] text-fe-grey-600" />
				{#if activeGroups > 0}
					<span
						class="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-fe-brand-600 text-[9px] font-semibold text-white"
					>
						{activeGroups}
					</span>
				{/if}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-48">
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Icon name="person" class="text-fe-grey-600" />
				Owner
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-44">
				{#each owners as owner (owner)}
					<DropdownMenu.CheckboxItem
						checked={filters.owner.has(owner)}
						closeOnSelect={false}
						onCheckedChange={(checked) => {
							if (checked) filters.owner.add(owner);
							else filters.owner.delete(owner);
						}}
					>
						{owner === CURRENT_USER ? `${owner} (you)` : owner}
					</DropdownMenu.CheckboxItem>
				{/each}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Icon name="folder" class="text-fe-grey-600" />
				List
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-56">
				{#each jobLists as list (list.id)}
					<DropdownMenu.CheckboxItem
						checked={filters.list.has(list.id)}
						closeOnSelect={false}
						onCheckedChange={(checked) => {
							if (checked) filters.list.add(list.id);
							else filters.list.delete(list.id);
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
						checked={filters.list.has(NO_LIST)}
						closeOnSelect={false}
						onCheckedChange={(checked) => {
							if (checked) filters.list.add(NO_LIST);
							else filters.list.delete(NO_LIST);
						}}
					>
						<ListIcon
							icon="folder"
							class="size-5 rounded-[4px] border border-dashed border-fe-grey-400 text-fe-grey-500"
						/>
						{NO_LIST_LABEL}
					</DropdownMenu.CheckboxItem>
				{/if}
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Icon name="input" class="text-fe-grey-600" />
				Source
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-48">
				{#each sourceGroups as group, index (group.label ?? index)}
					{#if index > 0}
						<DropdownMenu.Separator />
					{/if}
					{#if group.label}
						<DropdownMenu.Label>{group.label}</DropdownMenu.Label>
					{/if}
					{#each group.options as option (option.value)}
						{@const checked = filters.source.has(option.value)}
						<DropdownMenu.CheckboxItem
							{checked}
							closeOnSelect={false}
							onCheckedChange={(checked) => {
								if (checked) filters.source.add(option.value);
								else filters.source.delete(option.value);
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
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Icon name="category" class="text-fe-grey-600" />
				Type
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-54">
				{#each TYPE_OPTIONS as option (option.value)}
					<DropdownMenu.CheckboxItem
						checked={filters.type.has(option.value)}
						closeOnSelect={false}
						onCheckedChange={(checked) => {
							if (checked) filters.type.add(option.value);
							else filters.type.delete(option.value);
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
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger>
				<Icon name="check_circle" class="text-fe-grey-600" />
				Status
			</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent class="w-40">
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
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>

		<DropdownMenu.Separator />
		<DropdownMenu.Item disabled={activeGroups === 0} onclick={() => filters.clear()}>
			<Icon name="filter_list_off" class="text-fe-grey-600" />
			Clear filters
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>

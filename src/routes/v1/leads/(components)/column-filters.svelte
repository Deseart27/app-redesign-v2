<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Popover from '$lib/components/ui/popover';
	import * as Select from '$lib/components/ui/select';
	import type { TableColumn } from './data-table.svelte';
	import {
		activeFilters,
		ENRICHABLE_KEYS,
		isStatusOperator,
		newFilter,
		operatorLabel,
		operatorNeedsValue,
		operatorsFor,
		statusOptionsFor,
		type ColumnFilter,
		type FilterOperator
	} from './filters';

	let {
		columns,
		filters
	}: {
		columns: TableColumn[];
		/** Shared session state — mutated in place, never reassigned. */
		filters: ColumnFilter[];
	} = $props();

	const activeCount = $derived(activeFilters(filters).length);

	function columnLabel(key: string): string {
		return columns.find((column) => column.key === key)?.label ?? key;
	}

	function addFilter() {
		filters.push(newFilter(columns[0].key));
	}

	function removeFilter(id: string) {
		const index = filters.findIndex((filter) => filter.id === id);
		if (index >= 0) filters.splice(index, 1);
	}

	function clearFilters() {
		filters.splice(0, filters.length);
	}

	function setColumn(filter: ColumnFilter, key: string) {
		filter.key = key;
		if (!isStatusOperator(filter.operator)) return;
		if (!ENRICHABLE_KEYS.has(key)) {
			// Status operators don't exist on regular columns.
			filter.operator = 'contains';
			filter.value = '';
		} else if (!statusOptionsFor(key).some((option) => option.value === filter.value)) {
			// e.g. "Valid" doesn't apply to phone numbers.
			filter.value = '';
		}
	}

	function setOperator(filter: ColumnFilter, operator: FilterOperator) {
		// The value control changes between text input and status select.
		if (isStatusOperator(filter.operator) !== isStatusOperator(operator)) filter.value = '';
		filter.operator = operator;
	}
</script>

<div class="mr-0.5 ml-1.5 h-4 w-px bg-fe-grey-400"></div>

<Popover.Root
	onOpenChange={(open) => {
		// Opening on an empty state starts a first filter row right away.
		if (open && filters.length === 0) addFilter();
	}}
>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button variant="ghost" size="sm" class="text-fe-grey-700" {...props}>
				<Icon name="filter_list" class="text-base text-fe-grey-600" />
				Filter by
				{#if activeCount > 0}
					<span
						class="flex h-4 min-w-4 items-center justify-center rounded-full bg-fe-brand-600 px-1 text-[11px] font-medium text-white tabular-nums"
					>
						{activeCount}
					</span>
				{/if}
				<!-- <Icon name="expand_more" class="text-base text-fe-grey-600" /> -->
			</Button>
		{/snippet}
	</Popover.Trigger>

	<Popover.Content align="start" class="w-135 p-2">
		<div class="flex flex-col gap-1.5">
			{#each filters as filter (filter.id)}
				<div class="flex items-center gap-1.5">
					<Select.Root
						type="single"
						value={filter.key}
						onValueChange={(value) => setColumn(filter, value)}
					>
						<Select.Trigger class="h-8 w-40 shrink-0" aria-label="Column">
							{columnLabel(filter.key)}
						</Select.Trigger>
						<Select.Content>
							{#each columns as column (column.key)}
								<Select.Item value={column.key} label={column.label}>
									<Icon name={column.icon} class="text-base text-fe-grey-600" />
									{column.label}
								</Select.Item>
							{/each}
						</Select.Content>
					</Select.Root>

					<Select.Root
						type="single"
						value={filter.operator}
						onValueChange={(value) => setOperator(filter, value as FilterOperator)}
					>
						<Select.Trigger class="h-8 w-40 shrink-0" aria-label="Condition">
							{operatorLabel(filter.operator)}
						</Select.Trigger>
						<Select.Content>
							{#each operatorsFor(filter.key) as operator (operator.value)}
								<Select.Item value={operator.value} label={operator.label} />
							{/each}
						</Select.Content>
					</Select.Root>

					{#if isStatusOperator(filter.operator)}
						{@const options = statusOptionsFor(filter.key)}
						{@const selected = options.find((option) => option.value === filter.value)}
						<Select.Root
							type="single"
							value={filter.value}
							onValueChange={(value) => (filter.value = value)}
						>
							<Select.Trigger class="h-8 min-w-0 flex-1" aria-label="Status">
								{#if selected}
									<span class="flex items-center gap-1.5">
										<Icon name={selected.icon} class={`text-base ${selected.iconClass}`} />
										{selected.label}
									</span>
								{:else}
									<span class="text-fe-grey-500">Select status...</span>
								{/if}
							</Select.Trigger>
							<Select.Content>
								{#each options as option (option.value)}
									<Select.Item value={option.value} label={option.label}>
										<Icon name={option.icon} class={`text-base ${option.iconClass}`} />
										{option.label}
									</Select.Item>
								{/each}
							</Select.Content>
						</Select.Root>
					{:else if operatorNeedsValue(filter.operator)}
						<Input
							bind:value={filter.value}
							placeholder="Value..."
							class="h-8 min-w-0 flex-1"
							aria-label={`${columnLabel(filter.key)} filter value`}
						/>
					{:else}
						<div class="flex-1"></div>
					{/if}

					<Button
						variant="ghost"
						size="icon-sm"
						class="shrink-0"
						aria-label="Remove filter"
						onclick={() => removeFilter(filter.id)}
					>
						<Icon name="close" class="text-base text-fe-grey-600" />
					</Button>
				</div>
			{/each}

			<div class="flex items-center justify-between pt-0.5">
				<Button variant="ghost" size="sm" class="text-fe-grey-700" onclick={addFilter}>
					<Icon name="add" class="text-base text-fe-grey-600" />
					Add filter
				</Button>
				{#if filters.length > 0}
					<Button
						variant="ghost"
						size="sm"
						class="text-primary hover:bg-fe-brand-50 hover:text-primary"
						onclick={clearFilters}
					>
						Clear all
					</Button>
				{/if}
			</div>
		</div>
	</Popover.Content>
</Popover.Root>

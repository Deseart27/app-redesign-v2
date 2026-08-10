<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Popover from '$lib/components/ui/popover';
	import * as Select from '$lib/components/ui/select';
	import {
		CRM_PROPERTIES,
		newCrmCriteriaGroup,
		newCrmCriterion,
		type CrmCriteriaGroup,
		type CrmCriterion,
		type CrmOperator
	} from '$lib/data/contacts.svelte';

	/**
	 * The audience of a CRM enrichment. Conditions render as compact pills —
	 * "Job title *contains* Manager" — AND-ed together along a row, with a
	 * trailing "+" to extend it; rows OR together, stacked along a vertical
	 * spine ("Add filter" starts a new one). Clicking a pill edits it in a
	 * popover with the same row anatomy as the tables' column filters.
	 */
	let {
		criteria
	}: {
		/** Mutated in place — the caller owns the array. */
		criteria: CrmCriteriaGroup[];
	} = $props();

	/** The condition pill whose editor popover is open, if any. */
	let openId = $state<string | null>(null);

	function propertyLabel(key: string): string {
		return CRM_PROPERTIES.find((property) => property.key === key)?.label ?? key;
	}

	function optionsFor(key: string): string[] | undefined {
		return CRM_PROPERTIES.find((property) => property.key === key)?.options;
	}

	/** Select properties pick from fixed values; text ones can also match partially. */
	function operatorsFor(key: string): Array<{ value: CrmOperator; label: string }> {
		const base: Array<{ value: CrmOperator; label: string }> = [
			{ value: 'is', label: 'is' },
			{ value: 'is-not', label: 'is not' }
		];
		return optionsFor(key) ? base : [{ value: 'contains', label: 'contains' }, ...base];
	}

	function operatorLabel(operator: CrmOperator): string {
		return operator === 'is-not' ? 'is not' : operator;
	}

	function setProperty(criterion: CrmCriterion, key: string) {
		if (criterion.property === key) return;
		criterion.property = key;
		// The value vocabulary changes with the property.
		criterion.value = '';
		if (!operatorsFor(key).some((operator) => operator.value === criterion.operator)) {
			criterion.operator = 'is';
		}
	}

	// New conditions open their editor right away.
	function addCondition(group: CrmCriteriaGroup) {
		const criterion = newCrmCriterion();
		group.conditions.push(criterion);
		openId = criterion.id;
	}

	function addGroup() {
		const group = newCrmCriteriaGroup();
		criteria.push(group);
		openId = group.conditions[0].id;
	}

	/** Removing a group's last condition removes the group itself. */
	function removeCriterion(group: CrmCriteriaGroup, id: string) {
		if (openId === id) openId = null;
		const index = group.conditions.findIndex((criterion) => criterion.id === id);
		if (index >= 0) group.conditions.splice(index, 1);
		if (group.conditions.length === 0) {
			const groupIndex = criteria.findIndex((candidate) => candidate.id === group.id);
			if (groupIndex >= 0) criteria.splice(groupIndex, 1);
		}
	}

	/** The very last remaining condition can't be removed. */
	const lastCondition = $derived(criteria.length === 1 && criteria[0].conditions.length === 1);
</script>

<div class="flex flex-col">
	{#each criteria as group, groupIndex (group.id)}
		{#if groupIndex > 0}
			<!-- Rows OR together: a labelled break in the vertical spine. -->
			<div class="flex w-8 flex-col items-center" aria-hidden="true">
				<span class="h-2 w-px bg-fe-grey-300"></span>
				<span class="py-0.5 text-xs font-medium text-fe-grey-500">OR</span>
				<span class="h-2 w-px bg-fe-grey-300"></span>
			</div>
		{/if}

		<div class="flex flex-wrap items-center gap-1.5" role="group" aria-label="Condition group">
			{#each group.conditions as criterion, index (criterion.id)}
				{@const options = optionsFor(criterion.property)}
				{#if index > 0}
					<span
						class="flex h-8 items-center rounded-md border border-border bg-white px-2 text-xs font-medium text-fe-grey-500"
						aria-hidden="true"
					>
						AND
					</span>
				{/if}

				<Popover.Root
					open={openId === criterion.id}
					onOpenChange={(open) => {
						if (open) openId = criterion.id;
						else if (openId === criterion.id) openId = null;
					}}
				>
					<Popover.Trigger>
						{#snippet child({ props })}
							<!-- Pill summary: property and value dark, operator grey. -->
							<button
								{...props}
								type="button"
								class="flex h-8 min-w-0 cursor-pointer items-center gap-1 rounded-md border border-border bg-white px-2.5 text-sm shadow-xs transition-colors hover:bg-muted"
							>
								<span class="shrink-0 font-medium text-fe-grey-950">
									{propertyLabel(criterion.property)}
								</span>
								<span class="shrink-0 text-fe-grey-500">{operatorLabel(criterion.operator)}</span>
								{#if criterion.value}
									<span class="truncate font-medium text-fe-grey-950">{criterion.value}</span>
								{:else}
									<span class="text-fe-grey-400">value…</span>
								{/if}
							</button>
						{/snippet}
					</Popover.Trigger>

					<Popover.Content align="start" class="w-110 p-2">
						<div class="flex items-center gap-1.5">
							<Select.Root
								type="single"
								value={criterion.property}
								onValueChange={(value) => setProperty(criterion, value)}
							>
								<Select.Trigger class="h-8 w-40 shrink-0" aria-label="HubSpot property">
									{propertyLabel(criterion.property)}
								</Select.Trigger>
								<Select.Content>
									{#each CRM_PROPERTIES as property (property.key)}
										<Select.Item value={property.key} label={property.label} />
									{/each}
								</Select.Content>
							</Select.Root>

							<Select.Root
								type="single"
								value={criterion.operator}
								onValueChange={(value) => (criterion.operator = value as CrmOperator)}
							>
								<Select.Trigger class="h-8 w-28 shrink-0" aria-label="Condition">
									{operatorLabel(criterion.operator)}
								</Select.Trigger>
								<Select.Content>
									{#each operatorsFor(criterion.property) as operator (operator.value)}
										<Select.Item value={operator.value} label={operator.label} />
									{/each}
								</Select.Content>
							</Select.Root>

							{#if options}
								<Select.Root
									type="single"
									value={criterion.value}
									onValueChange={(value) => (criterion.value = value)}
								>
									<Select.Trigger class="h-8 min-w-0 flex-1" aria-label="Value">
										{#if criterion.value}
											{criterion.value}
										{:else}
											<span class="text-fe-grey-500">Select value...</span>
										{/if}
									</Select.Trigger>
									<Select.Content>
										{#each options as option (option)}
											<Select.Item value={option} label={option} />
										{/each}
									</Select.Content>
								</Select.Root>
							{:else}
								<Input
									bind:value={criterion.value}
									placeholder="Value..."
									class="h-8 min-w-0 flex-1"
									aria-label={`${propertyLabel(criterion.property)} value`}
								/>
							{/if}

							<Button
								variant="ghost"
								size="icon-sm"
								class="shrink-0"
								aria-label="Remove condition"
								disabled={lastCondition}
								onclick={() => removeCriterion(group, criterion.id)}
							>
								<Icon name="close" class="text-base text-fe-grey-600" />
							</Button>
						</div>
					</Popover.Content>
				</Popover.Root>
			{/each}

			<!-- Extends the row with an AND condition. -->
			<Button
				variant="outline"
				size="icon-sm"
				class="size-8 shrink-0 text-fe-grey-600"
				aria-label="Add condition to this group"
				onclick={() => addCondition(group)}
			>
				<Icon name="add" class="text-base" />
			</Button>
		</div>
	{/each}

	<!-- The spine continues to "Add filter", which starts a new OR row. -->
	<div class="flex w-8 flex-col items-center" aria-hidden="true">
		<span class="h-2 w-px bg-fe-grey-300"></span>
		<span class="py-0.5 text-xs font-medium text-fe-grey-500">OR</span>
		<span class="h-2 w-px bg-fe-grey-300"></span>
	</div>
	<div>
		<Button variant="outline" size="sm" class="text-primary hover:text-primary" onclick={addGroup}>
			<Icon name="add" class="text-base" />
			Add filter
		</Button>
	</div>
</div>

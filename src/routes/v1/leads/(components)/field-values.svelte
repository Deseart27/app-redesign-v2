<script lang="ts" module>
	import type { FieldStatus } from '$lib/data/contacts.svelte';

	/** Icon + color per verification status — same palette as the donuts. */
	export const STATUS_META: Record<FieldStatus, { icon: string; label: string; class: string }> = {
		valid: { icon: 'check_circle', label: 'Valid', class: 'text-green-500' },
		mobile: { icon: 'check_circle', label: 'Mobile', class: 'text-green-500' },
		'catch-all': { icon: 'help', label: 'Catch-all', class: 'text-yellow-500' },
		landline: { icon: 'warning', label: 'Landline', class: 'text-yellow-500' },
		invalid: { icon: 'cancel', label: 'Invalid', class: 'text-red-400' }
	};
</script>

<script lang="ts">
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import type { FieldValue } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';

	let { values }: { values: FieldValue[] } = $props();

	const primary = $derived(values[0]);
</script>

{#snippet valueList()}
	<Tooltip.Content
		side="bottom"
		class="flex flex-col items-stretch gap-1.5 rounded-lg border border-grey-200 bg-white p-2 text-grey-900 shadow-md"
		arrowClasses="bg-white fill-white"
	>
		{#each values as item (item.value)}
			<div class="flex items-center gap-1.5">
				<Icon
					name={STATUS_META[item.status].icon}
					class={cn('text-[14px]', STATUS_META[item.status].class)}
				/>
				<span class="text-sm whitespace-nowrap">{item.value}</span>
				<span class="ml-auto pl-3 text-xs text-grey-500">{STATUS_META[item.status].label}</span>
			</div>
		{/each}
	</Tooltip.Content>
{/snippet}

{#if primary.status === 'invalid'}
	<!-- Invalid results are masked — the tooltip reveals what was found. -->
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props })}
				<span {...props} class="flex min-w-0 items-center gap-1.5">
					<Icon name="cancel" class="shrink-0 text-[14px] text-red-400" />
					<span class="truncate text-sm text-grey-600">
						{values.length} found, flagged as invalid
					</span>
				</span>
			{/snippet}
		</Tooltip.Trigger>
		{@render valueList()}
	</Tooltip.Root>
{:else}
	<span title={STATUS_META[primary.status].label} class="flex min-w-0 items-center gap-1.5">
		<Icon
			name={STATUS_META[primary.status].icon}
			class={cn('shrink-0 text-[14px]', STATUS_META[primary.status].class)}
		/>
		<span class="truncate text-sm text-grey-900">{primary.value}</span>
	</span>
	{#if values.length > 1}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<span
						{...props}
						class="flex h-5 shrink-0 items-center rounded-full border border-grey-200 bg-white px-1.5 text-xs font-medium text-grey-700 tabular-nums"
					>
						+{values.length - 1}
					</span>
				{/snippet}
			</Tooltip.Trigger>
			{@render valueList()}
		</Tooltip.Root>
	{/if}
{/if}

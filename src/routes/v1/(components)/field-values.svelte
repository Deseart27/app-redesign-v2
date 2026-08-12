<script lang="ts" module>
	import type { FieldStatus } from '$lib/data/contacts.svelte';

	/** Icon + color per verification status — same palette as the donuts. */
	export const STATUS_META: Record<FieldStatus, { icon: string; label: string; class: string }> = {
		valid: { icon: 'verified_user', label: 'Valid', class: 'text-green-500' },
		mobile: { icon: 'verified_user', label: 'Mobile', class: 'text-green-500' },
		'catch-all': { icon: 'help', label: 'Catch-all', class: 'text-yellow-500' },
		landline: { icon: 'warning', label: 'Landline', class: 'text-yellow-500' },
		invalid: { icon: 'cancel', label: 'Invalid', class: 'text-red-400' }
	};
</script>

<script lang="ts">
	import { toast } from 'svelte-sonner';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import type { FieldValue } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';

	let { values }: { values: FieldValue[] } = $props();

	const primary = $derived(values[0]);

	// Only confirmed-good values are worth rating — catch-all/landline/invalid
	// already carry their own caveat.
	const RATABLE: ReadonlySet<FieldStatus> = new Set(['valid', 'mobile']);

	function rate(item: FieldValue, correct: boolean) {
		// Fire-and-forget for now — no rating is stored.
		toast.success(correct ? 'Marked as correct — thanks!' : 'Marked as incorrect — thanks!', {
			description: item.value
		});
	}
</script>

{#snippet thumbs(item: FieldValue)}
	<!-- Double-clicks are swallowed so rapid rating never opens the cell editor. -->
	<Button
		variant="ghost"
		size="icon-xs"
		aria-label={`Mark ${item.value} as correct`}
		onclick={() => rate(item, true)}
		ondblclick={(event: MouseEvent) => event.stopPropagation()}
	>
		<Icon name="thumb_up" class="text-[14px] text-fe-grey-600" />
	</Button>
	<Button
		variant="ghost"
		size="icon-xs"
		aria-label={`Mark ${item.value} as incorrect`}
		onclick={() => rate(item, false)}
		ondblclick={(event: MouseEvent) => event.stopPropagation()}
	>
		<Icon name="thumb_down" class="text-[14px] text-fe-grey-600" />
	</Button>
{/snippet}

{#snippet valueList()}
	<Tooltip.Content
		side="bottom"
		class="flex flex-col items-stretch gap-1.5 rounded-lg border border-border bg-white p-2 text-fe-grey-900 shadow-md"
		arrowClasses="bg-white fill-white"
	>
		{#each values as item (item.value)}
			<div class="flex items-center gap-1.5">
				<Icon
					name={STATUS_META[item.status].icon}
					class={cn('text-[14px]', STATUS_META[item.status].class)}
				/>
				<span class="text-sm whitespace-nowrap">{item.value}</span>
				<span class="ml-auto pl-3 text-xs text-fe-grey-500">{STATUS_META[item.status].label}</span>
				{#if RATABLE.has(item.status)}
					<span class="flex shrink-0 items-center">
						{@render thumbs(item)}
					</span>
				{/if}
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
					<span class="truncate text-sm text-fe-grey-600">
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
		<span class="truncate text-sm text-fe-grey-900">{primary.value}</span>
	</span>
	{#if values.length > 1}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<span
						{...props}
						class="flex h-5 shrink-0 items-center rounded-full border border-border bg-white px-1.5 text-xs font-medium text-fe-grey-700 tabular-nums"
					>
						+{values.length - 1}
					</span>
				{/snippet}
			</Tooltip.Trigger>
			{@render valueList()}
		</Tooltip.Root>
	{/if}
	{#if RATABLE.has(primary.status)}
		<!-- Revealed on row hover. -->
		<span class="ml-auto hidden shrink-0 items-center group-hover/row:flex">
			{@render thumbs(primary)}
		</span>
	{/if}
{/if}

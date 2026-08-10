<script lang="ts">
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import {
		LIST_COLORS,
		LIST_ICONS,
		touchList,
		type ContactList,
		type ListColor
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import ListIcon from '../../(components)/list-icon.svelte';

	let { list }: { list: ContactList } = $props();

	let open = $state(false);
	let query = $state('');

	const colors = Object.keys(LIST_COLORS) as ListColor[];

	const filteredIcons = $derived.by(() => {
		const q = query.trim().toLowerCase();
		if (!q) return LIST_ICONS;
		return LIST_ICONS.filter(
			(option) =>
				option.label.toLowerCase().includes(q) ||
				option.name.replaceAll('_', ' ').includes(q) ||
				option.keywords?.some((keyword) => keyword.includes(q))
		);
	});
</script>

<Popover.Root
	bind:open
	onOpenChangeComplete={(isOpen) => {
		if (!isOpen) query = '';
	}}
>
	<Popover.Trigger>
		{#snippet child({ props })}
			<button
				type="button"
				class="rounded-[5px] p-px transition-shadow hover:ring-2 hover:ring-ring/50"
				aria-label="Change list icon and color"
				{...props}
			>
				<ListIcon icon={list.icon} color={list.color} class="size-6 rounded-sm" />
			</button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="start" class="w-80 gap-0 p-0">
		<!-- Color swatches -->
		<div class="flex items-center gap-1.5 border-b border-border p-3">
			{#each colors as color (color)}
				<button
					type="button"
					class={cn(
						'flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110',
						LIST_COLORS[color].swatch
					)}
					aria-label={`Set color to ${color}`}
					aria-pressed={list.color === color}
					onclick={() => {
						list.color = color;
						touchList(list);
					}}
				>
					{#if list.color === color}
						<Icon name="check" class="text-[14px] text-white" />
					{/if}
				</button>
			{/each}
		</div>

		<!-- Search -->
		<div class="border-b border-border">
			<input
				bind:value={query}
				type="text"
				placeholder="Search icons..."
				aria-label="Search icons"
				class="h-10 w-full bg-transparent px-3 text-sm text-fe-grey-900 outline-none placeholder:text-fe-grey-600"
				{@attach (node: HTMLInputElement) => node.focus()}
			/>
		</div>

		<!-- Icon grid -->
		<div class="max-h-64 overflow-y-auto p-2">
			{#if filteredIcons.length === 0}
				<p class="px-2 py-6 text-center text-sm text-fe-grey-600">No icons match "{query}"</p>
			{:else}
				<div class="grid grid-cols-8">
					{#each filteredIcons as option (option.name)}
						<button
							type="button"
							class={cn(
								'flex size-9 items-center justify-center rounded-md hover:bg-fe-grey-100',
								LIST_COLORS[list.color].icon,
								list.icon === option.name && LIST_COLORS[list.color].chip
							)}
							title={option.label}
							aria-label={`Set icon to ${option.label}`}
							onclick={() => {
								list.icon = option.name;
								touchList(list);
								open = false;
							}}
						>
							<Icon name={option.name} class="text-[20px]" />
						</button>
					{/each}
				</div>
			{/if}
		</div>
	</Popover.Content>
</Popover.Root>

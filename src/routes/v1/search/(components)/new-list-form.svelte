<script lang="ts" module>
	import type { ListColor } from '$lib/data/contacts.svelte';

	/** Pending list config — only written to the db when the action is finalized. */
	export interface NewListDraft {
		name: string;
		icon: string;
		color: ListColor;
	}

	export function newListDraft(): NewListDraft {
		return { name: '', icon: 'folder', color: 'grey' };
	}
</script>

<script lang="ts">
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { LIST_COLORS, LIST_ICONS } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import ListIcon from '../../leads/(components)/list-icon.svelte';

	let { draft = $bindable() }: { draft: NewListDraft } = $props();

	const colors = Object.keys(LIST_COLORS) as ListColor[];
</script>

<div class="flex flex-col gap-3 px-1 py-2">
	<div class="flex items-center gap-1.5">
		<ListIcon icon={draft.icon} color={draft.color} class="size-7 shrink-0 rounded-md" />
		<input
			bind:value={draft.name}
			type="text"
			placeholder="List name..."
			aria-label="New list name"
			class="h-7 w-full rounded-md border border-grey-200 bg-white px-2 text-sm outline-none placeholder:text-grey-600 focus:border-ring focus:ring-2 focus:ring-ring/50"
			onkeydown={(event) => event.stopPropagation()}
			{@attach (node: HTMLInputElement) => node.focus()}
		/>
	</div>

	<div class="flex items-center justify-between px-0.5">
		{#each colors as color (color)}
			<button
				type="button"
				class={cn(
					'flex size-5 items-center justify-center rounded-full transition-transform hover:scale-110',
					LIST_COLORS[color].swatch
				)}
				aria-label={`Set color to ${color}`}
				aria-pressed={draft.color === color}
				onclick={() => (draft.color = color)}
			>
				{#if draft.color === color}
					<Icon name="check" class="text-[12px] text-white" />
				{/if}
			</button>
		{/each}
	</div>

	<div class="max-h-28 overflow-y-auto rounded-md border border-grey-200 p-1">
		<div class="grid grid-cols-8">
			{#each LIST_ICONS as option (option.name)}
				<button
					type="button"
					class={cn(
						'flex size-7 items-center justify-center rounded-md hover:bg-grey-100',
						LIST_COLORS[draft.color].icon,
						draft.icon === option.name && LIST_COLORS[draft.color].chip
					)}
					title={option.label}
					aria-label={`Set icon to ${option.label}`}
					onclick={() => (draft.icon = option.name)}
				>
					<Icon name={option.name} class="text-[18px]" />
				</button>
			{/each}
		</div>
	</div>
</div>

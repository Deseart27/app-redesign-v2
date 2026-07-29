<script lang="ts">
	import type { Snippet } from 'svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, type ListType } from '$lib/data/contacts.svelte';
	import { enrichmentUi } from './enrichments-state.svelte';

	let {
		type = 'people',
		left,
		filter
	}: {
		type?: ListType;
		left: Snippet;
		/** Rendered after the title (e.g. the column filters button). */
		filter?: Snippet;
	} = $props();

	const entityPlural = $derived(type === 'company' ? 'companies' : 'people');
</script>

<header class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-grey-200 px-3">
	<div class="flex min-w-0 items-center gap-0.5">
		{@render left()}
		{@render filter?.()}
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button size="sm" variant="ghost" {...props}>
						Actions
						<Icon name="expand_more" class="text-[16px] opacity-60" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-48">
				<DropdownMenu.Item disabled>
					<Icon name="drive_file_move" class="text-grey-600" />
					Move selection to ...
				</DropdownMenu.Item>

				<DropdownMenu.Separator />

				<DropdownMenu.Item>
					<Icon name="add" class="text-grey-600" />
					Import leads
				</DropdownMenu.Item>
				<DropdownMenu.Item>
					<Icon name={type === 'company' ? 'search' : 'search'} class="text-grey-600" />
					Find similar {entityPlural}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<ButtonGroup.Root>
			<Button size="sm" variant="outline">Export as...</Button>
			<Button size="icon-sm" variant="outline">
				<Icon name="custom-hubspot" />
			</Button>
		</ButtonGroup.Root>

		<Button size="sm">
			<Icon name="auto_awesome" class="opacity-75" />
			Enrich
		</Button>

		<!-- Reopen trigger only exists once the workspace has enrichment jobs. -->
		{#if type === 'people' && db.enrichments.length > 0 && enrichmentUi.collapsed}
			<Button
				variant="ghost"
				size="icon-sm"
				class="relative"
				aria-label="Show enrichments"
				onclick={() => (enrichmentUi.collapsed = false)}
			>
				<Icon name="menu_open" class="text-[18px] text-grey-600" />
				{#if enrichmentUi.selectedJobId}
					<span class="absolute top-0 right-0 size-2 rounded-full bg-brand-600"></span>
				{/if}
			</Button>
		{/if}
	</div>
</header>

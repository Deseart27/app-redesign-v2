<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { ENRICH_FIELDS, type EnrichField } from './enrich-fields';
	import EnrichMenu from './enrich-menu.svelte';

	let {
		field,
		personName,
		preselectedListId = null,
		onEnrich
	}: {
		field: EnrichField;
		personName: string;
		/** List checked by default in the "Add to list" submenu. */
		preselectedListId?: string | null;
		/** Called on Enrich with the chosen fields and resolved list, if any. */
		onEnrich: (fields: EnrichField[], listId?: string) => void;
	} = $props();

	const fieldMeta = $derived(ENRICH_FIELDS.find((candidate) => candidate.key === field)!);

	let open = $state(false);
</script>

<DropdownMenu.Root bind:open>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button variant="outline" size="xs" class="pl-1" {...props}>
				<Icon name="auto_awesome" class="text-base opacity-40" />
				{fieldMeta.cta}
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-64">
		<EnrichMenu
			subjectLabel={personName}
			initialField={field}
			{preselectedListId}
			onEnrich={(fields, listId) => {
				onEnrich(fields, listId);
				open = false;
			}}
		/>
	</DropdownMenu.Content>
</DropdownMenu.Root>

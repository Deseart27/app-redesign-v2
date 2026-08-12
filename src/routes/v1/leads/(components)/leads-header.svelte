<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ButtonGroup from '$lib/components/ui/button-group/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import type { Company, Contact, ListType } from '$lib/data/contacts.svelte';
	import type { EnrichField } from '../../(components)/enrich-fields';
	import EnrichMenu from '../../(components)/enrich-menu.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import ScopeStep, { type BulkScope } from '../../(components)/scope-step.svelte';
	import CrmPushDialog from './crm-push-dialog.svelte';
	import EnrichmentHistoryButton from './enrichment-history-button.svelte';
	import ListMembershipMenu from './list-membership-menu.svelte';
	import { getSurface } from './surface';

	let {
		type = 'people',
		selected = new SvelteSet<string>(),
		pageIds = [],
		allIds = [],
		divider = true,
		left,
		filter
	}: {
		type?: ListType;
		/** Checked row ids, owned by the page so the table and header agree. */
		selected?: SvelteSet<string>;
		/** Ids of the rows on the current table page. */
		pageIds?: string[];
		/** Ids of every row in the current view (after filters). */
		allIds?: string[];
		/** Off when the enrichment stats strip below draws the divider itself. */
		divider?: boolean;
		left: Snippet;
		/** Rendered after the title (e.g. the column filters button). */
		filter?: Snippet;
	} = $props();

	const surface = getSurface();

	const entityPlural = $derived(type === 'company' ? 'companies' : 'contacts');

	function entityLabel(count: number): string {
		if (type === 'company') return count === 1 ? 'company' : 'companies';
		return count === 1 ? 'contact' : 'contacts';
	}

	// --- Bulk actions -----------------------------------------------------
	let actionsOpen = $state(false);
	let enrichOpen = $state(false);
	// With no selection, a first dropdown step picks the scope to act on.
	let listScope = $state<BulkScope | null>(null);
	let enrichScope = $state<BulkScope | null>(null);

	function idsFor(scope: BulkScope | null): string[] {
		if (selected.size > 0) return [...selected];
		if (scope === 'page') return pageIds;
		if (scope === 'view') return allIds;
		return [];
	}

	function membersFor(ids: string[]): Array<Contact | Company> {
		const pool: Array<Contact | Company> =
			type === 'company' ? surface.companies : surface.contacts;
		const byId = new Map(pool.map((member) => [member.id, member]));
		return ids.map((id) => byId.get(id)).filter((member) => member !== undefined);
	}

	const bulkDisabled = $derived(selected.size === 0 && allIds.length === 0);

	function bulkEnrich(fields: EnrichField[], listId?: string) {
		const contacts = membersFor(idsFor(enrichScope)) as Contact[];
		const job = surface.startEnrichment(contacts, fields, listId);
		enrichOpen = false;
		selected.clear();
		toast.success(`Enrichment started on ${contacts.length} ${entityLabel(contacts.length)}`, {
			action: { label: 'View job', onClick: () => (enrichmentUi.selectedJobId = job.id) }
		});
	}

	// Push to CRM: the checked rows directly, or — with nothing checked — a
	// scope step picks between the current page and the whole view.
	let crmOpen = $state(false);
	let crmRecords = $state<Array<Contact | Company>>([]);

	function openCrmPush(ids: string[]) {
		crmRecords = membersFor(ids);
	}
</script>

<header
	class={[
		'flex h-14 shrink-0 items-center justify-between gap-2 px-3',
		divider && 'border-b border-border'
	]}
>
	<div class="flex min-w-0 items-center gap-px">
		{@render left()}
		{#if type === 'people' && surface.jobs.length > 0 && prototypeSettings.enrichmentDesign === 'header-full'}
			<!-- No enrichments sidebar in this design — the job history lives
			     behind this button, next to the title. -->
			<EnrichmentHistoryButton />
		{/if}
		{@render filter?.()}
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<!-- Bulk actions only make sense with checked rows, so the button
		     appears alongside the selection. -->
		{#if selected.size > 0}
			<DropdownMenu.Root
				bind:open={actionsOpen}
				onOpenChange={(next) => {
					if (next) listScope = null;
				}}
			>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button size="sm" variant="ghost" {...props}>
							Bulk actions
							<Icon name="expand_more" class="text-[16px] opacity-60" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-54">
					<DropdownMenu.Sub>
						<DropdownMenu.SubTrigger disabled={bulkDisabled}>
							<Icon name="drive_file_move" class="text-fe-grey-600" />
							Move to ...
						</DropdownMenu.SubTrigger>
						<DropdownMenu.SubContent class="w-64">
							{#if selected.size === 0 && listScope === null}
								<ScopeStep
									pageCount={pageIds.length}
									viewCount={allIds.length}
									onChoose={(scope) => (listScope = scope)}
								/>
							{:else}
								<ListMembershipMenu
									{type}
									members={membersFor(idsFor(listScope))}
									onCreated={() => (actionsOpen = false)}
								/>
							{/if}
						</DropdownMenu.SubContent>
					</DropdownMenu.Sub>

					<DropdownMenu.Separator />

					<DropdownMenu.Item>
						<Icon name="add" class="text-fe-grey-600" />
						Import leads
					</DropdownMenu.Item>
					<DropdownMenu.Item>
						<Icon name="search" class="text-fe-grey-600" />
						Find similar {entityPlural}
					</DropdownMenu.Item>
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}

		<ButtonGroup.Root>
			<Button size="sm" variant="outline">
				<Icon name="download" class="text-[16px] opacity-60" />
				Download
			</Button>
			<!-- The CRM section's data already lives in HubSpot — no push there. -->
			{#if surface.canPushToCrm && selected.size > 0}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								size="icon-sm"
								variant="outline"
								aria-label="Push to HubSpot"
								onclick={() => openCrmPush([...selected])}
							>
								<Icon name="custom-hubspot" />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content side="bottom">
						Push {selected.size} selected to HubSpot
					</Tooltip.Content>
				</Tooltip.Root>
			{:else if surface.canPushToCrm}
				<DropdownMenu.Root bind:open={crmOpen}>
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props: tooltipProps })}
								<DropdownMenu.Trigger {...tooltipProps}>
									{#snippet child({ props })}
										<Button
											{...props}
											size="icon-sm"
											variant="outline"
											disabled={bulkDisabled}
											aria-label="Push to HubSpot"
										>
											<Icon name="custom-hubspot" />
										</Button>
									{/snippet}
								</DropdownMenu.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="bottom">Push to HubSpot</Tooltip.Content>
					</Tooltip.Root>
					<DropdownMenu.Content align="end" class="w-64">
						<ScopeStep
							pageCount={pageIds.length}
							viewCount={allIds.length}
							onChoose={(scope) => {
								openCrmPush(scope === 'page' ? pageIds : allIds);
								crmOpen = false;
							}}
						/>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			{/if}
		</ButtonGroup.Root>

		<!-- Enrichment runs on people only, so companies get no Enrich button. -->
		{#if type === 'people'}
			<DropdownMenu.Root
				bind:open={enrichOpen}
				onOpenChange={(next) => {
					if (next) enrichScope = null;
				}}
			>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button size="sm" disabled={bulkDisabled} {...props}>
							<Icon name="auto_awesome" class="opacity-75" />
							Enrich
							{#if selected.size > 0}
								<span class="font-normal tabular-nums opacity-70">{selected.size}</span>
							{/if}
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="end" class="w-64">
					{#if selected.size === 0 && enrichScope === null}
						<ScopeStep
							pageCount={pageIds.length}
							viewCount={allIds.length}
							onChoose={(scope) => (enrichScope = scope)}
						/>
					{:else}
						{@const ids = idsFor(enrichScope)}
						<EnrichMenu
							count={ids.length}
							subjectLabel={`${ids.length} ${entityLabel(ids.length)}`}
							preselectedListId={page.params.listId ?? null}
							onEnrich={bulkEnrich}
						/>
					{/if}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
		{/if}

		{#if type === 'people' && surface.jobs.length > 0 && prototypeSettings.enrichmentDesign !== 'header-full' && enrichmentUi.collapsed}
			<Button
				variant="ghost"
				size="icon-sm"
				class="relative"
				aria-label="Show enrichments"
				onclick={() => (enrichmentUi.collapsed = false)}
			>
				<Icon name="menu_open" class="text-[18px] text-fe-grey-600" />
				{#if enrichmentUi.selectedJobId}
					<span class="absolute top-0 right-0 size-2 rounded-full bg-fe-brand-600"></span>
				{/if}
			</Button>
		{/if}
	</div>
</header>

<CrmPushDialog records={crmRecords} {type} onClose={() => (crmRecords = [])} />

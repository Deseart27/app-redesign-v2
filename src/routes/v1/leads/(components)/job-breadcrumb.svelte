<script lang="ts">
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, enrichmentJobName, type ContactList } from '$lib/data/contacts.svelte';
	import {
		crmAutomationFor,
		editCrmAutomation
	} from '../../(components)/crm-automations-state.svelte';
	import { CRM_TRIGGER_META } from '../../(components)/crm-enrichment-kinds';
	import { sourceMeta } from '../../(components)/enrichment-sources';
	import ListIcon from '../../(components)/list-icon.svelte';
	import { enrichmentUi } from '../../(components)/enrichments-state.svelte';
	import { getSurface } from './surface';

	let {
		list,
		count
	}: {
		/** Scope the view was filtered from — no list means the "All" view. */
		list?: ContactList;
		/** Rows currently visible under the job filter. */
		count: number;
	} = $props();

	// "All people" in Leads, "CRM contacts" in the CRM section.
	const surface = getSurface();

	const job = $derived(
		db.enrichments.find((candidate) => candidate.id === enrichmentUi.selectedJobId)
	);

	// Runs spawned by a CRM automation: the segment becomes a dropdown so
	// the rule can be edited right from the table header.
	const automation = $derived(crmAutomationFor(job?.automationId));
</script>

<!-- Scope crumb: navigates "up" by dropping the job filter. -->
<Button
	variant="ghost"
	size="sm"
	class="gap-2.5 pr-2 pl-0 text-lg font-medium text-fe-grey-600 hover:text-fe-grey-900"
	onclick={() => (enrichmentUi.selectedJobId = null)}
	aria-label="Back to {list ? list.name : surface.labels.allPeople}"
>
	{#if list}
		<ListIcon icon={list.icon} color={list.color} class="size-6 -translate-x-px rounded-[6px]" />
		<span class="max-w-40 truncate">{list.name}</span>
	{:else}
		{surface.labels.allPeople}
	{/if}
</Button>

<Icon name="chevron_right" class="text-[18px] text-fe-grey-500" />

<!-- Current segment: the job the table is filtered by. -->
{#if job && automation}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="ghost"
					size="sm"
					class="gap-2 px-1 text-lg font-medium text-fe-grey-900 hover:text-fe-grey-900"
				>
					<!-- Same chip anatomy as the job rows: the source leads, the
					     trigger sits on its corner. -->
					<span
						class="relative flex size-5 shrink-0 items-center justify-center rounded-[4px] {sourceMeta(
							job.source
						).chip}"
					>
						<Icon name={sourceMeta(job.source).icon} class="text-[13px]" />
						<span
							class="absolute -right-1 -bottom-1 flex size-3 items-center justify-center rounded-full ring-2 ring-white {CRM_TRIGGER_META[
								automation.trigger
							].chip}"
							title={CRM_TRIGGER_META[automation.trigger].label}
						>
							<Icon name={CRM_TRIGGER_META[automation.trigger].icon} class="text-[9px]" />
						</span>
					</span>
					<span class="max-w-60 truncate">{enrichmentJobName(job)}</span>
					<span class="font-normal text-fe-grey-600 tabular-nums">{count}</span>
					<Icon name="expand_more" class="text-[18px] text-fe-grey-500" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-48">
			<DropdownMenu.Item onclick={() => editCrmAutomation(automation.id)}>
				<Icon name="edit" class="text-fe-grey-600" />
				Edit automation
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{:else}
	<span class="flex min-w-0 items-center gap-2 px-1 text-lg font-medium text-fe-grey-900">
		<span class="max-w-60 truncate" title={job ? enrichmentJobName(job) : undefined}
			>{job ? enrichmentJobName(job) : 'Enrichment'}</span
		>
		<span class="font-normal text-fe-grey-600 tabular-nums">{count}</span>
	</span>
{/if}

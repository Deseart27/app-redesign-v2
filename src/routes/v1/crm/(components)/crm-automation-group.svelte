<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { cubicOut } from 'svelte/easing';
	import { slide } from 'svelte/transition';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import * as ContextMenu from '$lib/components/ui/context-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		crmScheduleLabel,
		enrichmentJobName,
		enrichmentStats,
		formatCount,
		jobUpdatedAt,
		relativeTime,
		type EnrichmentJob,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import {
		crmAutomationFor,
		editCrmAutomation
	} from '../../(components)/crm-automations-state.svelte';
	import { CRM_TRIGGER_META } from '../../(components)/crm-enrichment-kinds';
	import { integrationMeta } from '../../(components)/enrichment-sources';
	import { prototypeSettings } from '../../(components)/prototype-settings.svelte';
	import EnrichmentJobRow from '../../enrichments/(components)/enrichment-job-row.svelte';

	/**
	 * One automation's runs in the CRM history, folded under an accordion
	 * row. The header carries the automation's identity (trigger chip +
	 * name) and stats aggregated across every run; clicking anywhere on it
	 * unfolds the individual runs, which behave like regular history rows.
	 * The group sorts by its newest run, so it rises to the top of the
	 * history whenever the automation fires again. `jobs` can be empty —
	 * a fresh automation shows up before its first run, with an empty fold.
	 */
	let { automationId, jobs }: { automationId: string; jobs: EnrichmentJob[] } = $props();

	// Local so the fold survives the list re-sorting around it (the parent
	// keys groups by automation id).
	let expanded = $state(false);

	const automation = $derived(crmAutomationFor(automationId));

	// The "Automation details" prototype setting: clicking the row unfolds
	// the runs in place (accordion), or opens the automation sheet with the
	// runs rail. Deleted automations have no sheet to open, so they keep
	// the accordion either way.
	const sheetMode = $derived(
		prototypeSettings.crmAutomationDesign === 'sheet' && automation !== undefined
	);

	// Runs are passed newest-first; the newest one names the group when the
	// automation itself was deleted, and drives the header's timestamp.
	// Run-less groups only exist while their automation does, so the
	// automation fills in everywhere `newest` is missing.
	const newest = $derived<EnrichmentJob | undefined>(jobs[0]);
	const name = $derived(automation?.name ?? (newest ? enrichmentJobName(newest) : 'Automation'));
	const triggerMeta = $derived(
		CRM_TRIGGER_META[newest?.trigger ?? automation?.trigger ?? 'scheduled']
	);
	const integration = $derived(integrationMeta(newest?.source ?? 'HubSpot'));

	// Aggregates across every run — the header sums what the run rows show.
	const totals = $derived.by(() => {
		let total = 0;
		let mobileNumber = 0;
		let workEmail = 0;
		let personalEmail = 0;
		for (const job of jobs) {
			const stats = enrichmentStats(job);
			total += stats.total;
			mobileNumber += stats.phoneFound;
			workEmail += stats.workEmailFound;
			personalEmail += stats.personalEmailFound;
		}
		return { total, mobileNumber, workEmail, personalEmail };
	});

	/** Same found-count chips as the run rows, in the tables' field order. */
	const FIELD_META: Array<{ target: EnrichmentTarget; icon: string; label: string }> = [
		{ target: 'mobileNumber', icon: 'custom-phone', label: 'Phone numbers found across runs' },
		{ target: 'workEmail', icon: 'custom-work_email', label: 'Work emails found across runs' },
		{
			target: 'personalEmail',
			icon: 'custom-personal_email',
			label: 'Personal emails found across runs'
		}
	];

	const targets = $derived(
		FIELD_META.filter((field) => jobs.some((job) => job.targets.includes(field.target)))
	);

	// A run in flight takes over the header's status; otherwise the newest
	// run speaks for the automation.
	const running = $derived(jobs.find((job) => job.status === 'in-progress'));
	const runningStats = $derived(running ? enrichmentStats(running) : undefined);

	// `active` is the pause flag — the same one the edit sheet's switch
	// binds to, so the two stay in sync.
	function toggleActive() {
		if (!automation) return;
		automation.active = !automation.active;
		toast.success(automation.active ? 'Automation resumed' : 'Automation paused', {
			description: automation.active
				? `${automation.name} is live again and will keep enriching.`
				: `${automation.name} keeps its setup but won't run until resumed.`
		});
	}
</script>

<div class={cn(expanded && !sheetMode && 'bg-muted/30')}>
	<article class="relative flex h-14 items-center gap-3 px-4 hover:bg-muted/50">
		<!-- Stretched button: the whole header opens the automation — in
		     place (accordion) or in the sheet, per the prototype setting.
		     Right-click opens the automation's quick actions. -->
		<ContextMenu.Root>
			<ContextMenu.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						class="absolute inset-0"
						aria-expanded={sheetMode ? undefined : expanded}
						onclick={() => {
							if (sheetMode) editCrmAutomation(automationId);
							else expanded = !expanded;
						}}
					>
						<span class="sr-only">
							{sheetMode ? `Open ${name}` : `${expanded ? 'Collapse' : 'Expand'} ${name} runs`}
						</span>
					</button>
				{/snippet}
			</ContextMenu.Trigger>
			{#if automation}
				<ContextMenu.Content class="w-48">
					<ContextMenu.Item onclick={() => editCrmAutomation(automation.id)}>
						<Icon name="edit" class="text-fe-grey-600" />
						Edit automation
					</ContextMenu.Item>
					<ContextMenu.Item onclick={toggleActive}>
						<Icon name={automation.active ? 'pause' : 'play_arrow'} class="text-fe-grey-600" />
						{automation.active ? 'Pause automation' : 'Resume automation'}
					</ContextMenu.Item>
				</ContextMenu.Content>
			{/if}
		</ContextMenu.Root>

		<!-- Same anatomy as the run rows: the HubSpot chip leads, the trigger
		     shows as a small badge on its corner. -->
		{#if integration}
			<span
				class="relative flex size-5 shrink-0 items-center justify-center rounded-[4px] {integration.chip}"
			>
				<Icon name={integration.icon} class="text-[13px]" />
				<span
					class="absolute -right-1 -bottom-1 flex size-3 items-center justify-center rounded-full ring-2 ring-white {triggerMeta.chip}"
					title={triggerMeta.label.replace(' run', '')}
				>
					<Icon name={triggerMeta.icon} class="text-[9px]" />
				</span>
			</span>
		{/if}

		<span class="flex min-w-0 flex-1 items-center gap-1.5">
			<!-- Same breadcrumb anatomy as the run rows had: the automation
			     name leads in grey, the trigger kind is the dark leaf. -->
			<span class="max-w-36 shrink-0 truncate text-sm font-medium text-fe-grey-600" title={name}>
				{name}
			</span>
			<Icon name="chevron_right" class="shrink-0 text-[14px] text-fe-grey-500" />
			<span class="truncate text-sm font-medium text-fe-grey-950">
				{triggerMeta.label.replace(' run', ' enrichment')}
			</span>
			{#if automation}
				<!-- Same dot + label anatomy as the HubSpot sync status. -->
				<span
					class="flex h-5 shrink-0 items-center gap-1 rounded-full border border-border bg-white px-1.5 text-xs font-medium text-fe-grey-700"
					title={automation.active
						? 'This automation is live and will keep enriching'
						: 'This automation is paused — resume it from the right-click menu'}
				>
					<span
						class={cn(
							'size-1.5 rounded-full',
							automation.active ? 'bg-green-500' : 'bg-fe-grey-400'
						)}
					></span>
					{automation.active ? 'Live' : 'Paused'}
				</span>
			{/if}
			<span class="ml-0.5 shrink-0 text-xs text-fe-grey-500">
				{#if newest}
					{jobs.length}
					{jobs.length === 1 ? 'run' : 'runs'} · {relativeTime(jobUpdatedAt(newest))} · {newest.createdBy.split(
						' '
					)[0]}
				{:else if automation}
					No runs yet · created {relativeTime(automation.createdAt)} · {automation.createdBy.split(
						' '
					)[0]}
				{/if}
			</span>
		</span>

		{#if jobs.length > 0}
			<span class="flex shrink-0 items-center gap-1.5">
				<span
					class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
					title="Contacts enriched across runs"
				>
					<Icon name="group" class="text-[14px] text-fe-grey-600 opacity-60" />
					<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
						{formatCount(totals.total)}
					</span>
				</span>
				{#each targets as field (field.target)}
					<span
						class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
						title={field.label}
					>
						<Icon name={field.icon} class="text-[12px]" />
						<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
							{formatCount(totals[field.target])}
						</span>
					</span>
				{/each}
			</span>
		{/if}

		<span class="flex w-28 shrink-0 justify-end">
			{#if running && runningStats}
				<Badge variant="purple" class="pl-1.5">
					<Spinner class="size-3.5 text-primary" />
					{runningStats.processed}/{runningStats.total}
				</Badge>
			{:else if newest?.status === 'failed'}
				<Badge variant="red" class="pl-1.5">
					<Icon name="error" class="text-sm text-red-400" />
					Failed
				</Badge>
			{:else if newest}
				<Badge variant="green" class="pl-1.5">
					<Icon name="check_circle" class="text-sm text-green-500" />
					Finished
				</Badge>
			{/if}
		</span>

		<!-- Fold / drill-in indicator, in the slot where run rows put their
		     menu. -->
		<span class="flex size-7 shrink-0 items-center justify-center">
			{#if sheetMode}
				<Icon name="chevron_right" class="text-[16px] text-fe-grey-600" />
			{:else}
				<Icon
					name="expand_more"
					class={cn(
						'text-[16px] text-fe-grey-600 transition-transform duration-200',
						expanded && 'rotate-180'
					)}
				/>
			{/if}
		</span>
	</article>

	{#if expanded && !sheetMode}
		<div
			transition:slide={{ duration: 200, easing: cubicOut }}
			class="flex flex-col divide-y divide-fe-grey-100 border-t border-fe-grey-100"
		>
			{#each jobs as job (job.id)}
				<EnrichmentJobRow {job} nested />
			{:else}
				<div class="flex flex-col items-center gap-1 px-4 py-6 text-center">
					<Icon name="history" class="text-[18px] text-fe-grey-400" />
					<p class="text-sm font-medium text-fe-grey-700">No runs yet</p>
					<p class="text-xs text-fe-grey-500">
						{#if automation?.trigger === 'automatic'}
							Runs will show up here as soon as contacts match the criteria.
						{:else if automation?.schedule}
							Runs will show up here — this automation runs {crmScheduleLabel(automation.schedule)}.
						{:else}
							Runs of this automation will show up here.
						{/if}
					</p>
				</div>
			{/each}
		</div>
	{/if}
</div>

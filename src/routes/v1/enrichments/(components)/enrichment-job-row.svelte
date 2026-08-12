<script lang="ts">
	import { toast } from 'svelte-sonner';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as ContextMenu from '$lib/components/ui/context-menu';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		contactsInEnrichment,
		crmDb,
		db,
		enrichmentJobName,
		enrichmentSourceJobName,
		enrichmentStats,
		formatCount,
		jobLeadsPath,
		jobUpdatedAt,
		relativeTime,
		retryEnrichment,
		runDateLabel,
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
	import { gotoJobLeads } from '../../(components)/enrichments-state.svelte';
	import ListIcon from '../../(components)/list-icon.svelte';

	/**
	 * One job row of the enrichment history. The whole row opens the job's
	 * people — in Leads, or in the CRM section for CRM runs; the trailing
	 * menu holds the job actions. `nested` renders the compact variant used
	 * inside an automation's accordion group: indented, denser, and without
	 * the automation-name breadcrumb (the group header already carries it).
	 */
	let { job, nested = false }: { job: EnrichmentJob; nested?: boolean } = $props();

	const rowHref = $derived(jobLeadsPath(job));

	/** Found-count chips per target, matching the tables' field colors. */
	const FIELD_META: Record<EnrichmentTarget, { icon: string; label: string }> = {
		mobileNumber: { icon: 'custom-phone', label: 'Phone numbers found' },
		workEmail: { icon: 'custom-work_email', label: 'Work emails found' },
		personalEmail: { icon: 'custom-personal_email', label: 'Personal emails found' }
	};

	function foundFor(stats: ReturnType<typeof enrichmentStats>, target: EnrichmentTarget): number {
		if (target === 'mobileNumber') return stats.phoneFound;
		if (target === 'workEmail') return stats.workEmailFound;
		return stats.personalEmailFound;
	}

	function downloadCsv(job: EnrichmentJob) {
		const rows = contactsInEnrichment(job.id).map((contact) => [
			contact.name,
			contact.company,
			contact.jobTitle,
			contact.mobileNumber,
			contact.workEmail,
			contact.personalEmail
		]);
		const headers = [
			'Name',
			'Company',
			'Job title',
			'Mobile number',
			'Work email',
			'Personal email'
		];
		const escape = (value: string) =>
			/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
		const text = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
		const url = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
		const anchor = document.createElement('a');
		anchor.href = url;
		anchor.download = `${enrichmentJobName(job).toLowerCase().replaceAll(' ', '-')}.csv`;
		anchor.click();
		URL.revokeObjectURL(url);
	}

	function retry(job: EnrichmentJob) {
		const next = retryEnrichment(job);
		gotoJobLeads(next);
		toast.success('Enrichment restarted', {
			description: 'The job is running again on the same people.'
		});
	}

	const stats = $derived(enrichmentStats(job));

	// CRM jobs are started on HubSpot lists, which live in the CRM mirror.
	const jobList = $derived(
		(job.type === 'crm' ? crmDb.lists : db.lists).find((list) => list.id === job.listId)
	);

	// Jobs that came in through an integration lead with the tool's logo
	// instead of a list icon — the run belongs to that tool, not to a list.
	const integration = $derived(integrationMeta(job.source));

	// Runs spawned by a CRM automation keep the source chip but wear the
	// trigger as a small corner badge (clock / bolt), so they're
	// identifiable at a glance. When the rule still exists, right-clicking
	// the row (or the menu item) edits it.
	const triggerMeta = $derived(job.trigger ? CRM_TRIGGER_META[job.trigger] : undefined);
	const automation = $derived(crmAutomationFor(job.automationId));

	// CRM jobs are named after their HubSpot list; once the crumb shows the
	// list, repeating that name as the title would read "Stale SQLs › Stale
	// SQLs" — fall back to the source-based name instead.
	const title = $derived(
		job.type === 'crm' && jobList ? enrichmentSourceJobName(job) : enrichmentJobName(job)
	);
</script>

<article
	class={cn(
		'relative flex items-center gap-3 px-4 hover:bg-muted/50',
		nested ? 'h-12 pl-12' : 'h-14'
	)}
>
	<!-- Stretched link: the whole row opens the job. Plain clicks go through
	     gotoJobLeads (job filter + lists collapse); modified clicks keep the
	     browser's default (new tab etc.) via the href. Right-click opens
	     the same actions as the trailing "More" menu. -->
	<ContextMenu.Root>
		<ContextMenu.Trigger>
			{#snippet child({ props })}
				<a
					{...props}
					href={rowHref}
					class="absolute inset-0"
					onclick={(event) => {
						if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
						event.preventDefault();
						gotoJobLeads(job);
					}}
				>
					<span class="sr-only">Open {enrichmentJobName(job)}</span>
				</a>
			{/snippet}
		</ContextMenu.Trigger>
		<ContextMenu.Content class="w-44">
			<ContextMenu.Item onclick={() => gotoJobLeads(job)}>
				<Icon name="table_view" class="text-fe-grey-600" />
				View enrichment
			</ContextMenu.Item>
			<ContextMenu.Item disabled={job.status !== 'completed'} onclick={() => downloadCsv(job)}>
				<Icon name="download" class="text-fe-grey-600" />
				Download CSV
			</ContextMenu.Item>
			{#if automation}
				<ContextMenu.Item onclick={() => editCrmAutomation(automation.id)}>
					<Icon name="edit" class="text-fe-grey-600" />
					Edit automation
				</ContextMenu.Item>
			{/if}
			{#if job.status === 'failed'}
				<ContextMenu.Item onclick={() => retry(job)}>
					<Icon name="play_arrow" class="text-fe-grey-600" />
					Retry
				</ContextMenu.Item>
			{/if}
		</ContextMenu.Content>
	</ContextMenu.Root>

	{#if integration}
		<span
			class="relative flex size-5 shrink-0 items-center justify-center rounded-[4px] {integration.chip}"
		>
			<Icon name={integration.icon} class="text-[13px]" />
			{#if triggerMeta}
				<span
					class="absolute -right-1 -bottom-1 flex size-3 items-center justify-center rounded-full ring-2 ring-white {triggerMeta.chip}"
					title={triggerMeta.label}
				>
					<Icon name={triggerMeta.icon} class="text-[9px]" />
				</span>
			{/if}
		</span>
	{:else if jobList}
		<ListIcon icon={jobList.icon} color={jobList.color} class="size-5 rounded-[4px]" />
	{:else}
		<!-- Same "no list" placeholder as the Add to list dropdown. -->
		<ListIcon
			icon="folder"
			class="size-5 rounded-[4px] border border-dashed border-fe-grey-400 text-fe-grey-500"
		/>
	{/if}

	<span class="flex min-w-0 flex-1 items-center gap-1.5">
		<!-- Breadcrumb title: the container the run belongs to, then the run —
		     "Favorites › Manual enrichment" for list jobs, "Stale SQLs ›
		     Scheduled run" for automation runs. -->
		{#if triggerMeta}
			{#if nested}
				<!-- Inside the automation's accordion the kind is already on the
				     header — the run's date is what tells runs apart. -->
				<span class="truncate text-sm font-medium text-fe-grey-950">
					{runDateLabel(jobUpdatedAt(job))}
				</span>
			{:else}
				<span
					class="max-w-36 shrink-0 truncate text-sm font-medium text-fe-grey-600"
					title="Part of the {enrichmentJobName(job)} automation"
				>
					{enrichmentJobName(job)}
				</span>
				<Icon name="chevron_right" class="shrink-0 text-[14px] text-fe-grey-500" />
				<span class="truncate text-sm font-medium text-fe-grey-950">
					{triggerMeta.label}
				</span>
			{/if}
		{:else}
			{#if jobList}
				<span
					class="max-w-36 shrink-0 truncate text-sm font-medium text-fe-grey-600"
					title="Started in {jobList.name}"
				>
					{jobList.name}
				</span>
				<Icon name="chevron_right" class="shrink-0 text-[14px] text-fe-grey-500" />
			{/if}
			<span class="truncate text-sm font-medium text-fe-grey-950">
				{title}
			</span>
		{/if}
		<!-- Nested rows drop the meta: the date is the title and the group
		     header already carries the owner. -->
		{#if !nested}
			<span class="ml-0.5 shrink-0 text-xs text-fe-grey-500">
				{relativeTime(jobUpdatedAt(job))} · {job.createdBy.split(' ')[0]}
			</span>
		{/if}
	</span>

	<span class="flex shrink-0 items-center gap-1.5">
		<span
			class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
			title="People in this enrichment"
		>
			<Icon name="group" class="text-[14px] text-fe-grey-600 opacity-60" />
			<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
				{formatCount(stats.total)}
			</span>
		</span>
		{#each job.targets as target (target)}
			<span
				class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
				title={FIELD_META[target].label}
			>
				<Icon name={FIELD_META[target].icon} class="text-[12px]" />
				<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
					{formatCount(foundFor(stats, target))}
				</span>
			</span>
		{/each}
	</span>

	<span class="flex w-28 shrink-0 justify-end">
		{#if job.status === 'in-progress'}
			<Badge variant="purple" class="pl-1.5">
				<Spinner class="size-3.5 text-primary" />
				{stats.processed}/{stats.total}
			</Badge>
		{:else if job.status === 'failed'}
			<Badge variant="red" class="pl-1.5">
				<Icon name="error" class="text-sm text-red-400" />
				Failed
			</Badge>
		{:else}
			<Badge variant="green" class="pl-1.5">
				<Icon name="check_circle" class="text-sm text-green-500" />
				Finished
			</Badge>
		{/if}
	</span>

	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="ghost"
					size="icon-sm"
					class="relative z-10 shrink-0"
					aria-label="Job actions"
				>
					<Icon name="more_vert" class="text-[16px] text-fe-grey-600" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-44">
			<DropdownMenu.Item onclick={() => gotoJobLeads(job)}>
				<Icon name="table_view" class="text-fe-grey-600" />
				View enrichment
			</DropdownMenu.Item>
			<DropdownMenu.Item disabled={job.status !== 'completed'} onclick={() => downloadCsv(job)}>
				<Icon name="download" class="text-fe-grey-600" />
				Download CSV
			</DropdownMenu.Item>
			{#if automation}
				<DropdownMenu.Item onclick={() => editCrmAutomation(automation.id)}>
					<Icon name="edit" class="text-fe-grey-600" />
					Edit automation
				</DropdownMenu.Item>
			{/if}
			{#if job.status === 'failed'}
				<DropdownMenu.Item onclick={() => retry(job)}>
					<Icon name="play_arrow" class="text-fe-grey-600" />
					Retry
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</article>

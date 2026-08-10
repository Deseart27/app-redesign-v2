<script lang="ts">
	import { mergeProps } from 'bits-ui';
	import { page } from '$app/state';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Progress from '$lib/components/ui/progress/progress.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		contactsInEnrichment,
		enrichmentJobName,
		enrichmentStats,
		formatCount,
		jobUpdatedAt,
		relativeTime,
		type EnrichmentJob,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { crmAutomationFor, editCrmAutomation } from './crm-automations-state.svelte';
	import { CRM_TRIGGER_META } from './crm-enrichment-kinds';
	import { sourceLabel, sourceMeta } from './enrichment-sources';
	import { enrichmentUi, toggleJobFilter } from './enrichments-state.svelte';

	let { jobs }: { jobs: EnrichmentJob[] } = $props();

	/** Right-clicking an automation run edits the rule behind it. */
	function editAutomationOf(job: EnrichmentJob, event: Event) {
		const automation = crmAutomationFor(job.automationId);
		if (!automation) return;
		event.preventDefault();
		editCrmAutomation(automation.id);
	}

	/** Field chips on the cards and rows in the tooltip, matching the table. */
	const FIELD_META: Record<EnrichmentTarget, { icon: string; label: string; chip: string }> = {
		mobileNumber: { icon: 'custom-phone', label: 'Phone numbers', chip: 'bg-fe-brand-100' },
		workEmail: { icon: 'custom-work_email', label: 'Work emails', chip: 'bg-pink-100' },
		personalEmail: { icon: 'custom-personal_email', label: 'Personal emails', chip: 'bg-blue-100' }
	};

	// On a list page, a job's numbers describe its members in that list —
	// not the whole run — so they match what the table can show.
	function statsFor(job: EnrichmentJob) {
		const listId = page.params.listId;
		const members = contactsInEnrichment(job.id);
		return enrichmentStats(
			job,
			listId ? members.filter((contact) => contact.listIds.includes(listId)) : members
		);
	}

	function percent(fraction: number): string {
		return `${Math.round(fraction * 100)}%`;
	}
</script>

<Tooltip.Provider delayDuration={200}>
	{#each jobs as job (job.id)}
		{@const selected = enrichmentUi.selectedJobId === job.id}
		{@const stats = statsFor(job)}
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						type="button"
						{...mergeProps(props, {
							onclick: () => toggleJobFilter(job.id),
							oncontextmenu: (event: Event) => editAutomationOf(job, event)
						})}
						class={cn(
							'mb-0.5 flex h-[52px] shrink-0 items-center gap-3 rounded-lg border border-transparent px-2.5 text-left transition-colors',
							selected ? 'bg-fe-grey-100 hover:bg-fe-grey-50' : 'hover:bg-accent',
							!selected && enrichmentUi.selectedJobId && 'opacity-50'
						)}
					>
						<!-- Same chip metrics as ListIcon rows in the Lists sidebar.
						     Automation runs wear their trigger as a corner badge. -->
						<span
							class={cn(
								'relative flex size-5 shrink-0 items-center justify-center rounded-[4px]',
								sourceMeta(job.source).chip
							)}
						>
							<Icon name={sourceMeta(job.source).icon} class="text-[13px]" />
							{#if job.trigger}
								<span
									class={cn(
										'absolute -right-1 -bottom-1 flex size-3 items-center justify-center rounded-full ring-2 ring-white',
										CRM_TRIGGER_META[job.trigger].chip
									)}
									title={CRM_TRIGGER_META[job.trigger].label}
								>
									<Icon name={CRM_TRIGGER_META[job.trigger].icon} class="text-[9px]" />
								</span>
							{/if}
						</span>

						<span class="flex min-w-0 flex-1 flex-col">
							<span class="flex items-center gap-1.5 text-sm font-medium text-fe-grey-950">
								<span class="truncate">{enrichmentJobName(job)}</span>
								{#if job.status === 'in-progress'}
									<Spinner class="size-3 shrink-0 text-primary" />
								{:else if job.status === 'failed'}
									<Icon name="error" class="shrink-0 text-[14px] text-red-400" />
								{/if}
							</span>
							<span class="truncate text-xs text-fe-grey-600">
								{#if job.status === 'in-progress'}
									Enriching… {stats.processed}/{stats.total} people
								{:else if job.status === 'failed'}
									Failed — no credits charged
								{:else}
									{relativeTime(jobUpdatedAt(job))} · {job.createdBy}
								{/if}
							</span>
						</span>

						{#if selected}
							<span class="text-xs font-medium text-fe-brand-600">Clear</span>
						{/if}

						<!-- Asked-data chips, hidden for now.
						<span class="flex shrink-0 items-center gap-0.5">
							{#each job.targets as target (target)}
								<span
									class={cn(
										'flex size-4 items-center justify-center rounded-[4px]',
										FIELD_META[target].chip
									)}
								>
									<Icon name={FIELD_META[target].icon} class="text-[11px]" />
								</span>
							{/each}
						</span>
						-->

						<span
							class="flex h-5 shrink-0 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
						>
							<Icon name="group" class="text-[14px] text-fe-grey-600 opacity-60" />
							<span class="text-xs font-medium text-fe-grey-700 tabular-nums">
								{formatCount(stats.total)}
							</span>
						</span>
					</button>
				{/snippet}
			</Tooltip.Trigger>

			<Tooltip.Content
				side="left"
				sideOffset={8}
				class="flex w-72 flex-col items-stretch gap-3 rounded-lg border border-border bg-white p-3 text-fe-grey-900 shadow-md"
				arrowClasses="bg-white fill-white"
			>
				{#if job.status === 'failed'}
					<p class="text-xs leading-relaxed text-red-500">
						This enrichment failed before processing any contact. No credits were charged.
					</p>
				{:else}
					{#if job.status === 'in-progress'}
						<div class="flex flex-col gap-1.5 border-b border-border pb-3">
							<div class="flex items-center justify-between text-xs text-fe-grey-600">
								<span class="flex items-center gap-1.5">
									<Spinner class="size-3 text-primary" />
									Enriching...
								</span>
								<span class="tabular-nums">{stats.processed}/{stats.total} contacts</span>
							</div>
							<Progress value={stats.processed} max={stats.total} class="h-1" />
						</div>
					{/if}

					<div class="flex flex-col gap-2">
						{#each job.targets as target (target)}
							{@const found =
								target === 'mobileNumber'
									? stats.phoneFound
									: target === 'workEmail'
										? stats.workEmailFound
										: stats.personalEmailFound}
							<div class="flex items-center gap-2">
								<span
									class={cn(
										'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
										FIELD_META[target].chip
									)}
								>
									<Icon name={FIELD_META[target].icon} class="text-[13px]" />
								</span>
								<span class="min-w-0 flex-1 truncate text-sm text-fe-grey-700">
									{FIELD_META[target].label}
								</span>
								<span class="text-sm font-medium text-fe-grey-900 tabular-nums">{found}</span>
							</div>
						{/each}
					</div>

					<div class="flex flex-col gap-2 border-t border-border pt-3">
						<div class="flex items-center gap-2">
							<Icon name="storage" class="text-[16px] text-fe-grey-600 opacity-70" />
							<span class="flex-1 text-sm text-fe-grey-700">Providers checked</span>
							<span class="text-sm font-medium text-fe-grey-900 tabular-nums">
								{job.providersChecked}
							</span>
						</div>
						<div class="flex items-center gap-2">
							<Icon name="insights" class="text-[16px] text-fe-grey-600 opacity-70" />
							<span class="flex-1 text-sm text-fe-grey-700">Success rate</span>
							<span class="text-sm font-medium text-fe-grey-900 tabular-nums">
								{stats.processed === 0 ? '—' : percent(stats.successRate)}
							</span>
						</div>
						<div class="flex items-center gap-2">
							<Icon name="custom-credits" class="text-[16px]" />
							<span class="flex-1 text-sm text-fe-grey-700">Credits spent</span>
							<span class="text-sm font-medium text-fe-grey-900 tabular-nums">
								{stats.creditsSpent.toLocaleString('en-US')}
							</span>
						</div>
					</div>
				{/if}

				<div class="flex items-center gap-2 border-t border-border pt-3 text-xs text-fe-grey-600">
					<Icon name={sourceMeta(job.source).icon} class="text-[14px] opacity-70" />
					<span class="min-w-0 flex-1 truncate">From {sourceLabel(job.source)}</span>
					<span class="shrink-0">by {job.createdBy.split(' ')[0]}</span>
				</div>
			</Tooltip.Content>
		</Tooltip.Root>
	{/each}
</Tooltip.Provider>

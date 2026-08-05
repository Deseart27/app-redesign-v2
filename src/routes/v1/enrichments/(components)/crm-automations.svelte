<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { enrichmentStats, formatCount } from '$lib/data/contacts.svelte';
	import {
		armCrmAutoTrigger,
		criterionLabel,
		crm,
		crmAutomationRuns,
		deleteCrmAutomation,
		matchingCrmContacts,
		nextRunLabel,
		runCrmAutomationNow,
		scheduleLabel,
		syncCrmSession,
		toggleCrmAutomation,
		type CrmAutomation
	} from '$lib/data/crm.svelte';
	import { cn } from '$lib/utils';

	/**
	 * The living configuration layer above the enrichment history: scheduled
	 * and automatic CRM enrichments, with their cadence and lifetime totals.
	 * Each execution is a regular job in the history below. Renders nothing
	 * when no automations exist.
	 */

	syncCrmSession();

	// A minute in, "new" CRM records match the automatic automation and a run
	// fires on its own — the automatic mode, demonstrated rather than told.
	$effect(() => {
		armCrmAutoTrigger((job, automation, count) => {
			toast.info(
				`${count} new ${count === 1 ? 'contact matches' : 'contacts match'} “${automation.name}”`,
				{
					description: 'They are being enriched automatically.',
					action: { label: 'View run', onClick: () => goto(`/v1/enrichments/${job.id}`) }
				}
			);
		});
	});

	const MODE_META = {
		scheduled: { icon: 'calendar_today', chip: 'bg-blue-100 text-blue-500' },
		automatic: { icon: 'autorenew', chip: 'bg-green-100 text-green-600' }
	} as const;

	function totalsFor(automation: CrmAutomation) {
		const runs = crmAutomationRuns(automation.id);
		let people = 0;
		let running = false;
		for (const run of runs) {
			people += enrichmentStats(run).total;
			if (run.status === 'in-progress') running = true;
		}
		return { runs: runs.length, people, running };
	}

	function metaLine(automation: CrmAutomation): string {
		if (automation.status === 'paused') return 'Paused';
		if (automation.mode === 'automatic') return 'Runs when new records match';
		const next = nextRunLabel(automation);
		return `${scheduleLabel(automation.schedule!)}${next ? ` · next run ${next}` : ''}`;
	}

	function runNow(automation: CrmAutomation) {
		const job = runCrmAutomationNow(automation);
		toast.success(`“${automation.name}” is running`, {
			description: 'Enriching every CRM record currently matching its criteria.',
			action: { label: 'View run', onClick: () => goto(`/v1/enrichments/${job.id}`) }
		});
	}

	function remove(automation: CrmAutomation) {
		deleteCrmAutomation(automation.id);
		toast.success(`Automation "${automation.name}" deleted`, {
			description: 'Its past runs stay in the enrichment history.'
		});
	}
</script>

{#if crm.automations.length > 0}
	<section class="flex flex-col gap-4">
		<header class="flex items-center justify-between gap-2">
			<h2 class="text-base font-medium text-grey-950">CRM automations</h2>
			<span class="flex items-center gap-1.5 text-xs text-grey-600">
				<Icon name="custom-hubspot" class="text-[14px]" />
				HubSpot
			</span>
		</header>

		<div
			class="flex flex-col divide-y divide-grey-100 rounded-xl border border-border bg-white shadow-xs"
		>
			{#each crm.automations as automation (automation.id)}
				{@const totals = totalsFor(automation)}
				{@const active = automation.status === 'active'}
				{@const mode = MODE_META[automation.mode]}
				<article class="flex h-14 items-center gap-3 px-4 hover:bg-muted/50">
					<!-- Mode chip — schedule vs instant trigger. -->
					<span
						class={cn(
							'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
							mode.chip,
							!active && 'opacity-40 grayscale'
						)}
					>
						<Icon name={mode.icon} class="text-[14px]" />
					</span>

					<span class="flex min-w-0 flex-1 items-center gap-1.5">
						<Tooltip.Provider delayDuration={300}>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<span
											{...props}
											class={cn(
												'truncate text-sm font-medium',
												active ? 'text-grey-950' : 'text-grey-600'
											)}
										>
											{automation.name}
										</span>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content side="bottom" align="start" class="max-w-72 p-2.5 text-xs">
									<p class="font-medium">Criteria</p>
									<ul class="mt-1 flex flex-col gap-0.5">
										{#each automation.criteria as criterion, index (index)}
											<li>{criterionLabel(criterion)}</li>
										{/each}
									</ul>
								</Tooltip.Content>
							</Tooltip.Root>
						</Tooltip.Provider>
						<span class="ml-0.5 shrink-0 text-xs text-grey-500">{metaLine(automation)}</span>
					</span>

					<span class="flex shrink-0 items-center gap-1.5">
						{#if totals.running}
							<Badge variant="purple" class="pl-1.5">
								<Spinner class="size-3.5 text-primary" />
								Running
							</Badge>
						{/if}
						<span
							class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
							title="Runs so far"
						>
							<Icon name="replay" class="text-[13px] text-grey-600 opacity-60" />
							<span class="text-xs font-medium text-grey-700 tabular-nums">
								{totals.runs}
								{totals.runs === 1 ? 'run' : 'runs'}
							</span>
						</span>
						<span
							class="flex h-5 items-center gap-0.5 rounded-full border border-border bg-white px-1.5"
							title="People enriched by this automation"
						>
							<Icon name="group" class="text-[14px] text-grey-600 opacity-60" />
							<span class="text-xs font-medium text-grey-700 tabular-nums">
								{formatCount(totals.people)}
							</span>
						</span>
					</span>

					<span class="flex w-20 shrink-0 justify-end">
						{#if active}
							<Badge variant="green" class="pl-1.5">
								<span class="size-1.5 rounded-full bg-green-500"></span>
								Active
							</Badge>
						{:else}
							<Badge variant="muted" class="pl-1.5">
								<Icon name="pause" class="text-sm text-grey-500" />
								Paused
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
									class="shrink-0"
									aria-label="Automation actions"
								>
									<Icon name="more_vert" class="text-[16px] text-grey-600" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end" class="w-44">
							<DropdownMenu.Item
								disabled={matchingCrmContacts(automation.criteria).length === 0}
								onclick={() => runNow(automation)}
							>
								<Icon name="play_arrow" class="text-grey-600" />
								Run now
							</DropdownMenu.Item>
							<DropdownMenu.Item onclick={() => toggleCrmAutomation(automation)}>
								<Icon name={active ? 'pause' : 'play_circle'} class="text-grey-600" />
								{active ? 'Pause' : 'Resume'}
							</DropdownMenu.Item>
							<DropdownMenu.Separator />
							<DropdownMenu.Item variant="destructive" onclick={() => remove(automation)}>
								<Icon name="delete" class="text-red-500" />
								Delete
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</article>
			{/each}
		</div>
	</section>
{/if}

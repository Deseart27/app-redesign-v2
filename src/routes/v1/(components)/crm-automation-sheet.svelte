<script lang="ts">
	import { toast } from 'svelte-sonner';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import * as Sheet from '$lib/components/ui/sheet';
	import Switch from '$lib/components/ui/switch/switch.svelte';
	import {
		crmContactsMatching,
		crmScheduleLabel,
		deleteCrmAutomation,
		formatCount,
		runCrmAutomation,
		WEEKDAYS,
		type CrmAutomation,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { automationUi, crmAutomationFor } from './crm-automations-state.svelte';
	import CrmCriteriaEditor from './crm-criteria-editor.svelte';
	import { CRM_TRIGGER_META } from './crm-enrichment-kinds';
	import { ENRICH_FIELDS } from './enrich-fields';

	/**
	 * Right-side sheet editing a CRM automation — its criteria, fields,
	 * schedule and active state. Mounted once in the v1 layout; opens from
	 * anywhere a run of the automation shows (history rows, timeline cards,
	 * the leads header's job breadcrumb). Edits apply live: the next run
	 * picks them up.
	 */
	const automation = $derived(crmAutomationFor(automationUi.editingId ?? undefined));

	function close() {
		automationUi.editingId = null;
	}

	const matchCount = $derived(automation ? crmContactsMatching(automation.criteria).length : 0);

	function toggleTarget(automation: CrmAutomation, key: EnrichmentTarget) {
		const index = automation.targets.indexOf(key);
		if (index >= 0) automation.targets.splice(index, 1);
		else automation.targets.push(key);
	}

	function runNow(automation: CrmAutomation) {
		runCrmAutomation(automation);
		close();
		toast.success(
			`Enrichment started on ${matchCount} matching ${matchCount === 1 ? 'contact' : 'contacts'}`
		);
	}

	function remove(automation: CrmAutomation) {
		deleteCrmAutomation(automation.id);
		close();
		toast.success(`${automation.name} deleted`, {
			description: 'Past runs stay in the enrichment history.'
		});
	}
</script>

<Sheet.Root open={automation !== undefined} onOpenChange={(open) => !open && close()}>
	<Sheet.Content side="right" class="gap-0 sm:max-w-lg">
		{#if automation}
			{@const meta = CRM_TRIGGER_META[automation.trigger]}
			<Sheet.Header class="border-b border-border">
				<Sheet.Title class="flex items-center gap-2.5">
					<span
						class={cn('flex size-5 shrink-0 items-center justify-center rounded-[4px]', meta.chip)}
					>
						<Icon name={meta.icon} class="text-[13px]" />
					</span>
					{automation.trigger === 'scheduled' ? 'Scheduled enrichment' : 'Automatic enrichment'}
				</Sheet.Title>
				<Sheet.Description>
					{automation.trigger === 'scheduled' && automation.schedule
						? `Runs ${crmScheduleLabel(automation.schedule).toLowerCase()} on whoever matches the criteria.`
						: 'Enriches contacts as soon as they match the criteria.'}
				</Sheet.Description>
			</Sheet.Header>

			<div class="flex flex-1 flex-col gap-5 overflow-y-auto p-4">
				<div class="flex flex-col gap-2">
					<h3 class="text-sm font-medium text-fe-grey-900">Name</h3>
					<Input bind:value={automation.name} class="h-8" aria-label="Automation name" />
				</div>

				<div class="flex flex-col gap-2">
					<h3 class="text-sm font-medium text-fe-grey-900">Criteria</h3>
					<!-- The editor draws its own group borders. -->
					<CrmCriteriaEditor criteria={automation.criteria} />
					<p class="flex items-center gap-1.5 text-xs text-fe-grey-600">
						<Icon name="group" class="text-[14px] opacity-70" />
						{formatCount(matchCount)}
						{matchCount === 1 ? 'contact matches' : 'contacts match'} in HubSpot today.
					</p>
				</div>

				<div class="flex flex-col gap-2">
					<h3 class="text-sm font-medium text-fe-grey-900">Enrichment data</h3>
					<div class="flex flex-col overflow-hidden rounded-lg border border-border">
						{#each ENRICH_FIELDS as field (field.key)}
							{@const checked = automation.targets.includes(field.key)}
							<button
								type="button"
								class="flex h-9 cursor-pointer items-center gap-2.5 border-b border-border px-3 transition-colors last:border-b-0 hover:bg-fe-grey-50"
								onclick={() => toggleTarget(automation, field.key)}
							>
								<span
									class={cn(
										'flex size-5 shrink-0 items-center justify-center rounded-[4px] transition-all',
										field.chip,
										!checked && 'opacity-40 grayscale'
									)}
								>
									<Icon name={field.icon} class="text-[14px]" />
								</span>
								<span class="text-sm text-fe-grey-950">{field.label}</span>
								<Checkbox
									{checked}
									class="pointer-events-none ml-auto size-3.5"
									tabindex={-1}
									aria-hidden="true"
								/>
							</button>
						{/each}
					</div>
				</div>

				{#if automation.trigger === 'scheduled' && automation.schedule}
					{@const schedule = automation.schedule}
					<div class="flex flex-col gap-2">
						<h3 class="text-sm font-medium text-fe-grey-900">Schedule</h3>
						<div class="flex items-center gap-1.5">
							<Select.Root
								type="single"
								value={schedule.frequency}
								onValueChange={(value) => (schedule.frequency = value as 'daily' | 'weekly')}
							>
								<Select.Trigger class="h-8 w-32 shrink-0" aria-label="Frequency">
									{schedule.frequency === 'daily' ? 'Every day' : 'Every week'}
								</Select.Trigger>
								<Select.Content>
									<Select.Item value="daily" label="Every day" />
									<Select.Item value="weekly" label="Every week" />
								</Select.Content>
							</Select.Root>
							{#if schedule.frequency === 'weekly'}
								<Select.Root
									type="single"
									value={String(schedule.weekday ?? 0)}
									onValueChange={(value) => (schedule.weekday = Number(value))}
								>
									<Select.Trigger class="h-8 w-32 shrink-0" aria-label="Day of week">
										{WEEKDAYS[schedule.weekday ?? 0]}
									</Select.Trigger>
									<Select.Content>
										{#each WEEKDAYS as weekday, index (weekday)}
											<Select.Item value={String(index)} label={weekday} />
										{/each}
									</Select.Content>
								</Select.Root>
							{/if}
							<span class="text-sm text-fe-grey-600">at</span>
							<Input type="time" bind:value={schedule.time} class="h-8 w-28" aria-label="Time" />
						</div>
					</div>
				{/if}

				<div class="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
					<div class="flex flex-col gap-0.5">
						<span class="text-sm font-medium text-fe-grey-900">Active</span>
						<span class="text-xs text-fe-grey-600">
							{automation.trigger === 'scheduled'
								? 'Paused schedules keep their setup but skip their runs.'
								: 'Paused automations stop watching for new matches.'}
						</span>
					</div>
					<Switch bind:checked={automation.active} aria-label="Active" />
				</div>
			</div>

			<Sheet.Footer class="flex-row border-t border-border">
				<Button
					variant="ghost"
					size="sm"
					class="text-red-600 hover:bg-red-50 hover:text-red-600"
					onclick={() => remove(automation)}
				>
					<Icon name="delete" class="text-[16px]" />
					Delete
				</Button>
				<Button variant="outline" size="sm" class="ml-auto" onclick={() => runNow(automation)}>
					<Icon name="play_arrow" class="text-[16px] opacity-75" />
					Run now
				</Button>
			</Sheet.Footer>
		{/if}
	</Sheet.Content>
</Sheet.Root>

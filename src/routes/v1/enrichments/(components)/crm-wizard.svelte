<script lang="ts" module>
	export type CrmStep = 'records' | 'configure';

	export const CRM_STEP_LABELS: Record<CrmStep, string> = {
		records: 'Select records',
		configure: 'Configure enrichment'
	};
</script>

<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Input from '$lib/components/ui/input/input.svelte';
	import type { EnrichmentJob, EnrichmentTarget } from '$lib/data/contacts.svelte';
	import {
		CRM_CONTACTS,
		CRM_OPERATORS,
		CRM_PROPERTIES,
		createCrmAutomation,
		crmProperty,
		isCriterionComplete,
		matchingCrmContacts,
		newCriterion,
		startCrmOneShot,
		suggestedAutomationName,
		syncCrmSession,
		type CrmAutomation,
		type CrmCriterion
	} from '$lib/data/crm.svelte';
	import { cn } from '$lib/utils';
	import { ENRICH_FIELDS, type EnrichField } from '../../(components)/enrich-fields';

	/**
	 * The CRM enrichment flow: criteria on CRM properties, then one configure
	 * step holding both the fields to enrich and the frequency (once /
	 * scheduled / automatic). Run-once starts a regular job; the other two
	 * create a CRM automation whose executions become jobs. HubSpot is
	 * assumed connected in the prototype.
	 */
	let {
		onExit,
		onStarted,
		onAutomationCreated
	}: {
		/** Called when backing out or after the flow finishes. */
		onExit?: () => void;
		/** Called once a run-once job is running (after the toast fires). */
		onStarted?: (job: EnrichmentJob) => void;
		/** Called once an automation is created (after the toast fires). */
		onAutomationCreated?: (automation: CrmAutomation) => void;
	} = $props();

	syncCrmSession();

	let step = $state<CrmStep>('records');
	const STEPS: CrmStep[] = ['records', 'configure'];

	// ---- Step 1: records (criteria on CRM properties) -----------------------

	let criteria = $state<CrmCriterion[]>([newCriterion()]);

	const matches = $derived(matchingCrmContacts(criteria));
	const hasCompleteCriterion = $derived(criteria.some(isCriterionComplete));

	/** Property switches reset the operator/value to the new kind's defaults. */
	function onPropertyChange(criterion: CrmCriterion, propertyId: string) {
		const property = crmProperty(propertyId);
		if (!property) return;
		criterion.property = propertyId;
		criterion.operator = CRM_OPERATORS[property.kind][0].value;
		criterion.value = property.kind === 'days' ? '30' : '';
	}

	const contactProperties = CRM_PROPERTIES.filter((property) => property.group === 'contact');
	const companyProperties = CRM_PROPERTIES.filter((property) => property.group === 'company');

	/** Lifecycle chips in the match preview, roughly funnel-colored. */
	const STAGE_CHIPS: Record<string, string> = {
		Subscriber: 'bg-grey-100 text-grey-600',
		Lead: 'bg-blue-100 text-blue-600',
		MQL: 'bg-purple-100 text-purple-600',
		SQL: 'bg-orange-100 text-orange-600',
		Opportunity: 'bg-yellow-100 text-yellow-700',
		Customer: 'bg-green-100 text-green-600'
	};

	// ---- Step 2: configure (fields + frequency) ---------------------------------

	const checkedFields = new SvelteSet<EnrichField>(['mobileNumber', 'workEmail']);

	function toggleField(key: EnrichField) {
		if (checkedFields.has(key)) checkedFields.delete(key);
		else checkedFields.add(key);
	}

	const creditsPerPerson = $derived(
		ENRICH_FIELDS.filter((field) => checkedFields.has(field.key)).reduce(
			(sum, field) => sum + field.credits,
			0
		)
	);

	// Frequency — the once/scheduled/automatic choice, as a compact dropdown
	// control (the scheduled cadence expands inline next to it).

	type TriggerMode = 'once' | 'scheduled' | 'automatic';

	const MODE_OPTIONS: Array<{
		mode: TriggerMode;
		icon: string;
		chip: string;
		label: string;
		description: string;
	}> = [
		{
			mode: 'once',
			icon: 'send',
			chip: 'bg-brand-100 text-brand-600',
			label: 'Run once',
			description: 'Enrich the records that currently match, one time.'
		},
		{
			mode: 'scheduled',
			icon: 'calendar_today',
			chip: 'bg-blue-100 text-blue-500',
			label: 'Run on a schedule',
			description: 'Run on every matching record at a recurring time.'
		},
		{
			mode: 'automatic',
			icon: 'autorenew',
			chip: 'bg-green-100 text-green-600',
			label: 'Run automatically',
			description: 'Enrich new records the moment they match your criteria.'
		}
	];

	let triggerMode = $state<TriggerMode>('once');
	let frequency = $state<'daily' | 'weekly'>('daily');
	let hour = $state(8);
	let automationName = $state('');

	const selectedMode = $derived(MODE_OPTIONS.find(({ mode }) => mode === triggerMode)!);

	/** "8am", "12pm"… for the compact inline hour picker. */
	function compactHour(value: number): string {
		return `${value % 12 === 0 ? 12 : value % 12}${value < 12 ? 'am' : 'pm'}`;
	}

	const namePlaceholder = $derived(suggestedAutomationName(criteria));
	const canStart = $derived(hasCompleteCriterion && checkedFields.size > 0);

	function start() {
		const targets = [...checkedFields] as EnrichmentTarget[];
		const chosenCriteria = $state.snapshot(criteria).filter(isCriterionComplete);

		if (triggerMode === 'once') {
			const job = startCrmOneShot(chosenCriteria, targets);
			toast.success(
				`Enrichment started on ${matches.length} CRM ${matches.length === 1 ? 'record' : 'records'}`,
				{
					description: 'Results are written back to HubSpot as they land.'
				}
			);
			onStarted?.(job);
			return;
		}

		const { automation, initialRun } = createCrmAutomation({
			name: automationName.trim() || namePlaceholder,
			criteria: chosenCriteria,
			targets,
			// Firmographics always ride along — free, like the provider waterfall.
			companyProfile: true,
			mode: triggerMode,
			schedule: triggerMode === 'scheduled' ? { frequency, hour } : undefined
		});
		toast.success(`Automation "${automation.name}" created`, {
			description:
				triggerMode === 'scheduled'
					? 'It will run at the scheduled time — or run it now from its row.'
					: initialRun
						? `Enriching the ${matches.length} records that already match — new matches follow automatically.`
						: 'New records are enriched the moment they match.'
		});
		onAutomationCreated?.(automation);
	}
</script>

<div class="flex w-full flex-col">
	<!-- Step breadcrumb + cancel, styled as the card's header bar. -->
	<header
		class="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border bg-grey-50 px-4"
	>
		<Breadcrumb.Root>
			<Breadcrumb.List>
				{#each STEPS as candidate, index (candidate)}
					{@const currentIndex = STEPS.indexOf(step)}
					{#if index > 0}
						<Breadcrumb.Separator />
					{/if}
					<Breadcrumb.Item>
						{#if step === candidate}
							<Breadcrumb.Page class="font-medium">{CRM_STEP_LABELS[candidate]}</Breadcrumb.Page>
						{:else if index < currentIndex}
							<!-- Completed steps navigate back — entered data is kept. -->
							<button
								type="button"
								class="cursor-pointer text-grey-700 transition-colors hover:text-foreground"
								onclick={() => (step = candidate)}
							>
								{CRM_STEP_LABELS[candidate]}
							</button>
						{:else}
							<span>{CRM_STEP_LABELS[candidate]}</span>
						{/if}
					</Breadcrumb.Item>
				{/each}
			</Breadcrumb.List>
		</Breadcrumb.Root>
		{#if onExit}
			<Button variant="ghost" size="icon-sm" aria-label="Cancel CRM enrichment" onclick={onExit}>
				<Icon name="close" class="text-[18px] text-grey-600" />
			</Button>
		{/if}
	</header>

	<div class="flex flex-col gap-6 p-4">
		{#if step === 'records'}
			<div class="flex flex-col gap-4">
				<!-- Connection status — the prototype assumes HubSpot is connected. -->
				<div class="flex items-center gap-2 text-sm text-grey-700">
					<span class="flex size-5 items-center justify-center rounded-[4px] bg-orange-100">
						<Icon name="custom-hubspot" class="text-[13px]" />
					</span>
					<span class="font-medium text-grey-900">HubSpot</span>
					<Badge size="sm" variant="green" class="gap-1">
						<span class="size-1.5 rounded-full bg-green-500"></span>
						Connected
					</Badge>
					<span class="text-xs text-grey-600">{CRM_CONTACTS.length} contacts synced</span>
				</div>

				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-grey-900">Enrich contacts matching</h2>
					{#each criteria as criterion, index (index)}
						{@const property = crmProperty(criterion.property)}
						<div class="grid grid-cols-[1fr_auto_1fr_32px] items-center gap-2">
							<select
								value={criterion.property}
								onchange={(event) => onPropertyChange(criterion, event.currentTarget.value)}
								class="h-8 w-full cursor-pointer rounded-md border border-border bg-white px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
							>
								<optgroup label="Contact properties">
									{#each contactProperties as option (option.id)}
										<option value={option.id}>{option.label}</option>
									{/each}
								</optgroup>
								<optgroup label="Company properties">
									{#each companyProperties as option (option.id)}
										<option value={option.id}>{option.label}</option>
									{/each}
								</optgroup>
							</select>

							<select
								bind:value={criterion.operator}
								class="h-8 cursor-pointer rounded-md border border-border bg-white px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
							>
								{#each CRM_OPERATORS[property?.kind ?? 'select'] as operator (operator.value)}
									<option value={operator.value}>{operator.label}</option>
								{/each}
							</select>

							{#if property?.kind === 'select'}
								<select
									bind:value={criterion.value}
									class="h-8 w-full cursor-pointer rounded-md border border-border bg-white px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
								>
									<option value="" disabled>Select…</option>
									{#each property.options ?? [] as option (option)}
										<option value={option}>{option}</option>
									{/each}
								</select>
							{:else if property?.kind === 'days'}
								<div class="flex items-center gap-2">
									<Input
										inputmode="numeric"
										class="h-8 w-20 tabular-nums"
										bind:value={criterion.value}
									/>
									<span class="text-sm whitespace-nowrap text-grey-600">days ago</span>
								</div>
							{:else}
								<!-- Presence checks need no value. -->
								<span></span>
							{/if}

							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Remove filter"
								disabled={criteria.length === 1}
								onclick={() => criteria.splice(index, 1)}
							>
								<Icon name="close" class="text-[16px] text-grey-600" />
							</Button>
						</div>
					{/each}
					<Button
						variant="ghost"
						size="sm"
						class="w-fit"
						onclick={() => criteria.push(newCriterion())}
					>
						<Icon name="add" class="text-[16px]" />
						Add filter
					</Button>
				</div>

				{#if hasCompleteCriterion}
					<!-- Live matches — the wizard's payoff moment. -->
					<div class="overflow-hidden rounded-lg border border-border">
						<div
							class="flex items-center gap-1.5 border-b border-border bg-grey-50 px-3 py-1.5 text-xs text-grey-600"
						>
							<Icon name="group" class="text-[14px] opacity-60" />
							<span class="font-medium text-grey-900 tabular-nums">{matches.length}</span>
							of {CRM_CONTACTS.length} CRM contacts currently match
						</div>
						{#each matches.slice(0, 3) as record (record.id)}
							<div
								class="flex items-center gap-2 border-b border-grey-100 px-3 py-1.5 text-sm last:border-b-0"
							>
								<span class="font-medium text-grey-900">{record.name}</span>
								<span class="text-grey-600">· {record.company}</span>
								<span
									class={cn(
										'ml-auto rounded-full px-1.5 py-0.5 text-[11px] font-medium',
										STAGE_CHIPS[record.lifecycleStage] ?? 'bg-grey-100 text-grey-600'
									)}
								>
									{record.lifecycleStage}
								</span>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{:else if step === 'configure'}
			<div class="flex flex-col gap-5">
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-grey-900">Enrichment data</h2>
					<div class="flex flex-col overflow-hidden rounded-lg border border-border">
						{#each ENRICH_FIELDS as field (field.key)}
							{@const checked = checkedFields.has(field.key)}
							<button
								type="button"
								class="flex h-10 cursor-pointer items-center gap-2.5 border-b border-border px-3 transition-colors last:border-b-0 hover:bg-grey-50"
								onclick={() => toggleField(field.key)}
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
								<span class="text-sm text-grey-950">{field.label}</span>
								<span class="ml-auto text-xs text-grey-600 tabular-nums">
									{field.credits}
									{field.credits === 1 ? 'credit' : 'credits'}
								</span>
								<Checkbox
									{checked}
									class="pointer-events-none size-3.5"
									tabindex={-1}
									aria-hidden="true"
								/>
							</button>
						{/each}
					</div>
					<p class="flex items-center gap-1.5 text-xs text-grey-600">
						<Icon name="sync" class="text-[14px] opacity-70" />
						Company profile included for free — found data is written back to HubSpot and saved in FullEnrich.
					</p>
				</div>

				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-grey-900">When to run</h2>
					<div class="flex w-fit items-stretch">
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button
										{...props}
										variant="outline"
										size="lg"
										class={cn(triggerMode === 'scheduled' && 'rounded-r-none')}
									>
										<span
											data-color-lock
											class={cn(
												'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
												selectedMode.chip
											)}
										>
											<Icon name={selectedMode.icon} class="text-[14px]" />
										</span>
										{selectedMode.label}
										<Icon name="expand_more" class="text-[16px] text-grey-500" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start" class="w-80">
								{#each MODE_OPTIONS as option (option.mode)}
									<DropdownMenu.CheckboxItem
										checked={triggerMode === option.mode}
										onCheckedChange={() => (triggerMode = option.mode)}
										class="items-start py-2"
									>
										<span
											data-color-lock
											class={cn(
												'flex size-5 shrink-0 items-center justify-center rounded-[4px]',
												option.chip
											)}
										>
											<Icon name={option.icon} class="text-[14px]" />
										</span>
										<span class="flex min-w-0 flex-col">
											<span class="font-medium">{option.label}</span>
											<span class="text-xs text-grey-600">{option.description}</span>
										</span>
									</DropdownMenu.CheckboxItem>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>

						{#if triggerMode === 'scheduled'}
							<!-- Cadence expands inline, attached to the mode picker. -->
							<div
								class="-ml-px flex items-center gap-1.5 rounded-r-md border border-border bg-background px-3 text-sm text-grey-700 shadow-xs"
							>
								Every
								<DropdownMenu.Root>
									<DropdownMenu.Trigger
										class="flex cursor-pointer items-center gap-0.5 font-medium text-brand-600 transition-colors hover:text-brand-700"
									>
										{frequency === 'daily' ? 'day' : 'week'}
										<Icon name="expand_more" class="text-[14px]" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="start">
										<DropdownMenu.CheckboxItem
											checked={frequency === 'daily'}
											onCheckedChange={() => (frequency = 'daily')}
										>
											Every day
										</DropdownMenu.CheckboxItem>
										<DropdownMenu.CheckboxItem
											checked={frequency === 'weekly'}
											onCheckedChange={() => (frequency = 'weekly')}
										>
											Every week · Mondays
										</DropdownMenu.CheckboxItem>
									</DropdownMenu.Content>
								</DropdownMenu.Root>
								at
								<DropdownMenu.Root>
									<DropdownMenu.Trigger
										class="flex cursor-pointer items-center gap-0.5 font-medium text-brand-600 transition-colors hover:text-brand-700"
									>
										{compactHour(hour)}
										<Icon name="expand_more" class="text-[14px]" />
									</DropdownMenu.Trigger>
									<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
										{#each Array.from({ length: 24 }, (_, value) => value) as value (value)}
											<DropdownMenu.CheckboxItem
												checked={hour === value}
												onCheckedChange={() => (hour = value)}
											>
												{compactHour(value)}
											</DropdownMenu.CheckboxItem>
										{/each}
									</DropdownMenu.Content>
								</DropdownMenu.Root>
							</div>
						{/if}
					</div>
				</div>

				{#if triggerMode !== 'once'}
					<div class="flex flex-col gap-2">
						<h2 class="text-sm font-medium text-grey-900">Automation name</h2>
						<Input class="max-w-80" placeholder={namePlaceholder} bind:value={automationName} />
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- Continue / start actions, styled as the card's footer bar. Going back
	     happens through the breadcrumb in the header. -->
	<footer class="flex items-center gap-2 border-t border-border bg-grey-50 px-4 py-3">
		{#if step !== 'records'}
			<span class="text-sm text-grey-900 tabular-nums">
				{matches.length} matching {matches.length === 1 ? 'record' : 'records'}
			</span>
		{/if}
		<div class="ml-auto flex items-center gap-3">
			{#if step === 'records'}
				<Button size="sm" disabled={!hasCompleteCriterion} onclick={() => (step = 'configure')}>
					Continue
					{#if hasCompleteCriterion}
						<span class="font-normal tabular-nums opacity-70">
							with {matches.length} matching {matches.length === 1 ? 'record' : 'records'}
						</span>
					{/if}
				</Button>
			{:else}
				<span class="flex items-center gap-1 text-sm text-grey-900">
					<Icon name="custom-credits" class="text-[14px] text-credits-800" />
					{#if triggerMode === 'once'}
						<span class="tabular-nums">up to {creditsPerPerson * matches.length}</span>
						credits
					{:else}
						<span class="tabular-nums">up to {creditsPerPerson}</span>
						credits per record
					{/if}
				</span>
				<Button disabled={!canStart} onclick={start}>
					{#if triggerMode === 'once'}
						<Icon name="auto_awesome" class="opacity-75" />
						Start enrichment
					{:else}
						<Icon
							name={triggerMode === 'scheduled' ? 'calendar_today' : 'autorenew'}
							class="opacity-75"
						/>
						Create automation
					{/if}
				</Button>
			{/if}
		</div>
	</footer>
</div>

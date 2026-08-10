<script lang="ts" module>
	export type CrmWizardStep = 'criteria' | 'configure';

	export const CRM_WIZARD_STEP_LABELS: Record<CrmWizardStep, string> = {
		criteria: 'Filter contacts',
		configure: 'Configure enrichment'
	};
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { Input } from '$lib/components/ui/input';
	import * as Select from '$lib/components/ui/select';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		createCrmAutomation,
		crmContactsMatching,
		crmCriteriaSummary,
		crmScheduleLabel,
		formatCount,
		newCrmCriteriaGroup,
		runCrmAutomation,
		startCrmCriteriaEnrichment,
		WEEKDAYS,
		type CrmCriteriaGroup,
		type CrmSchedule,
		type EnrichmentJob,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import CrmCriteriaEditor from '../../(components)/crm-criteria-editor.svelte';
	import { crmKindMeta, type CrmEnrichmentKind } from '../../(components)/crm-enrichment-kinds';
	import { ENRICH_FIELDS, type EnrichField } from '../../(components)/enrich-fields';

	/**
	 * The CRM enrichment flow: define the criteria the HubSpot contacts must
	 * match, then the fields to find. Depending on `kind`, starting either
	 * runs one job right now (one-shot, on today's matches), or creates a
	 * standing automation (scheduled / automatic) whose runs land in the
	 * history like any other job.
	 */
	let {
		kind = 'one-shot',
		framed = false,
		onExit,
		onStarted
	}: {
		kind?: CrmEnrichmentKind;
		/**
		 * Bordered fixed header/footer bars with a scrollable middle — used by
		 * the dialog. Off by default: flat rows on the host's card (inline
		 * pages).
		 */
		framed?: boolean;
		/** Called when backing out of the wizard. */
		onExit?: () => void;
		/** Called once the run started (empty for scheduled — nothing ran yet). */
		onStarted?: (jobs: EnrichmentJob[]) => void;
	} = $props();

	let step = $state<CrmWizardStep>('criteria');
	const STEPS: CrmWizardStep[] = ['criteria', 'configure'];

	// ---- Step 1: criteria ----------------------------------------------------

	// The properties "load" from HubSpot when the wizard opens — pure
	// theater, the mirror is already in memory.
	let propertiesLoading = $state(true);
	onMount(() => {
		const timer = setTimeout(() => (propertiesLoading = false), 900);
		return () => clearTimeout(timer);
	});

	const criteria = $state<CrmCriteriaGroup[]>([newCrmCriteriaGroup()]);

	const matchingContacts = $derived(crmContactsMatching(criteria));
	const matchCount = $derived(matchingContacts.length);
	const hasCriteria = $derived(
		criteria.some((group) => group.conditions.some((criterion) => criterion.value !== ''))
	);

	// ---- Step 2: fields, schedule & name ---------------------------------------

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

	// Scheduled runs: frequency + time, defaulting to the classic 8pm.
	const schedule = $state<CrmSchedule>({ frequency: 'daily', weekday: 0, time: '20:00' });

	// Automations get a name for the history rows and the edit sheet — blank
	// falls back to the criteria summary ("Lifecycle stage is MQL").
	let name = $state('');
	const defaultName = $derived(crmCriteriaSummary(criteria));

	const canStart = $derived(hasCriteria && checkedFields.size > 0);

	function start() {
		const targets = [...checkedFields] as EnrichmentTarget[];
		const finalName = name.trim() || defaultName;
		if (kind === 'one-shot') {
			const job = startCrmCriteriaEnrichment(criteria, targets, { name: finalName });
			toast.success(
				`Enrichment started on ${matchCount} CRM ${matchCount === 1 ? 'contact' : 'contacts'}`,
				{
					description:
						'Contacts are imported to your lists — results are written back to HubSpot as they land.'
				}
			);
			onStarted?.([job]);
		} else if (kind === 'scheduled') {
			const automation = createCrmAutomation({
				trigger: 'scheduled',
				name: finalName,
				criteria,
				targets,
				schedule: { ...schedule }
			});
			toast.success(`Schedule created — runs ${crmScheduleLabel(automation.schedule!)}`, {
				description: 'Each run enriches whoever matches the criteria at that time.'
			});
			onStarted?.([]);
		} else {
			const automation = createCrmAutomation({
				trigger: 'automatic',
				name: finalName,
				criteria,
				targets
			});
			// The rule applies to everyone already matching — its first run
			// starts right away; new matches will follow as they qualify.
			const job = runCrmAutomation(automation);
			toast.success(
				`Automation on — enriching the ${matchCount} matching ${matchCount === 1 ? 'contact' : 'contacts'}`,
				{ description: 'New contacts are enriched as soon as they match the criteria.' }
			);
			onStarted?.([job]);
		}
	}
</script>

<div class="flex h-full w-full flex-col">
	<!-- Steps row — a fixed bordered bar when framed (dialog), otherwise flat
	     on the same card as the content, like the contacts wizard. The host's
	     close button (e.g. the dialog's) sits over its right side; ours only
	     shows when onExit is passed. -->
	<header
		class={cn(
			'flex shrink-0 items-center justify-between gap-2 px-5',
			framed ? 'h-12 border-b border-border' : 'pt-5'
		)}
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
							<Breadcrumb.Page class="font-medium">
								{CRM_WIZARD_STEP_LABELS[candidate]}
							</Breadcrumb.Page>
						{:else if index < currentIndex}
							<!-- Completed steps navigate back — entered data is kept. -->
							<button
								type="button"
								class="cursor-pointer text-fe-grey-700 transition-colors hover:text-foreground"
								onclick={() => (step = candidate)}
							>
								{CRM_WIZARD_STEP_LABELS[candidate]}
							</button>
						{:else}
							<span>{CRM_WIZARD_STEP_LABELS[candidate]}</span>
						{/if}
					</Breadcrumb.Item>
				{/each}
			</Breadcrumb.List>
		</Breadcrumb.Root>
		{#if onExit}
			<Button variant="ghost" size="icon-sm" aria-label="Cancel CRM enrichment" onclick={onExit}>
				<Icon name="close" class="text-[18px] text-fe-grey-600" />
			</Button>
		{/if}
	</header>

	<div class="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
		{#if step === 'criteria'}
			{#if propertiesLoading}
				<div
					class="flex items-center justify-center gap-2 rounded-lg border border-border py-12 text-sm text-fe-grey-600"
				>
					<Spinner class="size-4 text-primary" />
					Loading your HubSpot properties…
				</div>
			{:else}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-fe-grey-900">
						{kind === 'automatic' ? 'Enrich contacts matching' : 'Select the contacts to enrich'}
					</h2>
				<!-- The editor draws its own group borders. -->
				<CrmCriteriaEditor {criteria} />
					<p class="flex items-center gap-1.5 text-xs text-fe-grey-600">
						<Icon name="group" class="text-[14px] opacity-70" />
						{formatCount(matchCount)}
						{matchCount === 1 ? 'contact matches' : 'contacts match'} in HubSpot today{kind ===
						'automatic'
							? ' — new contacts are enriched as soon as they qualify'
							: ''}.
					</p>
				</div>
			{/if}
		{:else}
			<div class="flex flex-col gap-2">
				<h2 class="text-sm font-medium text-fe-grey-900">Enrichment data</h2>
				<div class="flex flex-col overflow-hidden rounded-lg border border-border">
					{#each ENRICH_FIELDS as field (field.key)}
						{@const checked = checkedFields.has(field.key)}
						<button
							type="button"
							class="flex h-10 cursor-pointer items-center gap-2.5 border-b border-border px-3 transition-colors last:border-b-0 hover:bg-fe-grey-50"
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
							<span class="text-sm text-fe-grey-950">{field.label}</span>
							<span class="ml-auto text-xs text-fe-grey-600 tabular-nums">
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
				<p class="flex items-center gap-1.5 text-xs text-fe-grey-600">
					<Icon name="sync" class="text-[14px] opacity-70" />
					Company profile included for free — found data is written back to HubSpot and saved in FullEnrich.
				</p>
			</div>

			{#if kind === 'scheduled'}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-fe-grey-900">Schedule</h2>
					<div class="flex items-center gap-1.5">
						<Select.Root
							type="single"
							value={schedule.frequency}
							onValueChange={(value) => (schedule.frequency = value as 'daily' | 'weekly')}
						>
							<Select.Trigger class="h-8 w-36 shrink-0" aria-label="Frequency">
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
					<p class="flex items-center gap-1.5 text-xs text-fe-grey-600">
						<Icon name="schedule" class="text-[14px] opacity-70" />
						Each run enriches whoever matches the criteria at that time — already-enriched contacts aren't
						charged again.
					</p>
				</div>
			{/if}

			{#if kind !== 'one-shot'}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-fe-grey-900">
						{kind === 'scheduled' ? 'Schedule name' : 'Automation name'}
					</h2>
					<Input bind:value={name} placeholder={defaultName} class="h-8" aria-label="Name" />
				</div>
			{/if}
		{/if}
	</div>

	<!-- Actions row with continue / start and the credits cost — a fixed
	     bordered bar when framed, flat otherwise. Going back happens through
	     the breadcrumb up top. -->
	<footer
		class={cn(
			'flex shrink-0 items-center gap-2 px-5',
			framed ? 'border-t border-border py-3' : 'pb-5'
		)}
	>
		{#if step !== 'criteria'}
			<span class="text-sm text-fe-grey-900 tabular-nums">
				{formatCount(matchCount)}
				{matchCount === 1 ? 'contact matches' : 'contacts match'}
			</span>
		{/if}
		<div class="ml-auto flex items-center gap-3">
			{#if step === 'criteria'}
				<Button size="sm" disabled={!hasCriteria} onclick={() => (step = 'configure')}>
					Continue
					{#if hasCriteria}
						<span class="font-normal tabular-nums opacity-70">
							with {formatCount(matchCount)}
							{matchCount === 1 ? 'contact' : 'contacts'}
						</span>
					{/if}
				</Button>
			{:else}
				<span class="flex items-center gap-1 text-sm text-fe-grey-900">
					<Icon name="custom-credits" class="text-[14px] text-fe-credits-800" />
					<span class="tabular-nums">up to {creditsPerPerson * matchCount}</span>
					credits{kind === 'scheduled' ? ' per run' : ''}
				</span>
				<Button disabled={!canStart} onclick={start}>
					<Icon name={crmKindMeta(kind).icon} class="opacity-75" />
					{kind === 'one-shot'
						? 'Start enrichment'
						: kind === 'scheduled'
							? 'Create schedule'
							: 'Turn on automation'}
				</Button>
			{/if}
		</div>
	</footer>
</div>

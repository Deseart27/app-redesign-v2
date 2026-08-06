<script lang="ts" module>
	export type CrmWizardStep = 'lists' | 'configure';

	export const CRM_WIZARD_STEP_LABELS: Record<CrmWizardStep, string> = {
		lists: 'Select lists',
		configure: 'Configure enrichment'
	};
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { toast } from 'svelte-sonner';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		crmDb,
		formatCount,
		startCrmListEnrichment,
		type ContactList,
		type EnrichmentJob,
		type EnrichmentTarget
	} from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import { ENRICH_FIELDS, type EnrichField } from '../../(components)/enrich-fields';
	import ListIcon from '../../(components)/list-icon.svelte';

	/**
	 * The simple CRM enrichment flow: pick the HubSpot lists to enrich, then
	 * the fields to find. Starts one job per selected list — each imports the
	 * list's contacts as leads and enriches them there.
	 */
	let {
		onExit,
		onStarted
	}: {
		/** Called when backing out of the wizard. */
		onExit?: () => void;
		/** Called once the jobs are running (after the toast fires). */
		onStarted?: (jobs: EnrichmentJob[]) => void;
	} = $props();

	let step = $state<CrmWizardStep>('lists');
	const STEPS: CrmWizardStep[] = ['lists', 'configure'];

	// ---- Step 1: HubSpot lists ----------------------------------------------

	// The lists "load" from HubSpot when the wizard opens — pure theater, the
	// mirror is already in memory.
	let listsLoading = $state(true);
	onMount(() => {
		const timer = setTimeout(() => (listsLoading = false), 900);
		return () => clearTimeout(timer);
	});

	const hubspotLists = $derived(crmDb.lists.filter((list) => list.type === 'people'));

	const selectedListIds = new SvelteSet<string>();

	function toggleList(list: ContactList) {
		if (selectedListIds.has(list.id)) selectedListIds.delete(list.id);
		else selectedListIds.add(list.id);
	}

	function memberCount(list: ContactList): number {
		return crmDb.contacts.filter((contact) => contact.listIds.includes(list.id)).length;
	}

	// Contacts across the selected lists, deduplicated — a record in two
	// selected lists is still one person for the counts and credits.
	const selectedContactCount = $derived(
		crmDb.contacts.filter((contact) => contact.listIds.some((id) => selectedListIds.has(id))).length
	);

	// ---- Step 2: fields ------------------------------------------------------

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

	const canStart = $derived(selectedListIds.size > 0 && checkedFields.size > 0);

	function start() {
		const targets = [...checkedFields] as EnrichmentTarget[];
		const lists = hubspotLists.filter((list) => selectedListIds.has(list.id));
		const jobs = lists.map((list) => startCrmListEnrichment(list, targets));
		toast.success(
			`${jobs.length === 1 ? 'Enrichment' : `${jobs.length} enrichments`} started on ${selectedContactCount} CRM ${selectedContactCount === 1 ? 'contact' : 'contacts'}`,
			{
				description:
					'Contacts are imported to your lists — results are written back to HubSpot as they land.'
			}
		);
		onStarted?.(jobs);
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
							<Breadcrumb.Page class="font-medium">
								{CRM_WIZARD_STEP_LABELS[candidate]}
							</Breadcrumb.Page>
						{:else if index < currentIndex}
							<!-- Completed steps navigate back — entered data is kept. -->
							<button
								type="button"
								class="cursor-pointer text-grey-700 transition-colors hover:text-foreground"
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
				<Icon name="close" class="text-[18px] text-grey-600" />
			</Button>
		{/if}
	</header>

	<div class="flex flex-col gap-4 p-4">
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
			<span class="text-xs text-grey-600">
				{formatCount(crmDb.contacts.length)} contacts synced
			</span>
		</div>

		{#if step === 'lists'}
			{#if listsLoading}
				<div
					class="flex items-center justify-center gap-2 rounded-lg border border-border py-12 text-sm text-grey-600"
				>
					<Spinner class="size-4 text-primary" />
					Loading your HubSpot lists…
				</div>
			{:else}
				<div class="flex flex-col gap-2">
					<h2 class="text-sm font-medium text-grey-900">Select the lists to enrich</h2>
					<div class="flex flex-col overflow-hidden rounded-lg border border-border">
						{#each hubspotLists as list (list.id)}
							{@const checked = selectedListIds.has(list.id)}
							{@const count = memberCount(list)}
							<button
								type="button"
								class="flex h-10 cursor-pointer items-center gap-2.5 border-b border-border px-3 transition-colors last:border-b-0 hover:bg-grey-50"
								onclick={() => toggleList(list)}
							>
								<Checkbox
									{checked}
									class="pointer-events-none size-3.5"
									tabindex={-1}
									aria-hidden="true"
								/>
								<ListIcon
									icon={list.icon}
									color={list.color}
									class={cn(
										'size-5 rounded-[4px] transition-all',
										!checked && 'opacity-60 grayscale'
									)}
								/>
								<span class="text-sm text-grey-950">{list.name}</span>
								<span class="ml-auto flex items-center gap-1 text-xs text-grey-600 tabular-nums">
									<Icon name="group" class="text-[14px] opacity-60" />
									{formatCount(count)}
								</span>
							</button>
						{/each}
					</div>
					<p class="flex items-center gap-1.5 text-xs text-grey-600">
						<Icon name="sync" class="text-[14px] opacity-70" />
						Lists are managed in HubSpot — their contacts are imported to FullEnrich when enriched.
					</p>
				</div>
			{/if}
		{:else}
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
		{/if}
	</div>

	<!-- Continue / start actions, styled as the card's footer bar. Going back
	     happens through the breadcrumb in the header. -->
	<footer class="flex items-center gap-2 border-t border-border bg-grey-50 px-4 py-3">
		{#if step !== 'lists'}
			<span class="text-sm text-grey-900 tabular-nums">
				{selectedListIds.size}
				{selectedListIds.size === 1 ? 'list' : 'lists'} · {formatCount(selectedContactCount)}
				{selectedContactCount === 1 ? 'contact' : 'contacts'}
			</span>
		{/if}
		<div class="ml-auto flex items-center gap-3">
			{#if step === 'lists'}
				<Button
					size="sm"
					disabled={selectedListIds.size === 0}
					onclick={() => (step = 'configure')}
				>
					Continue
					{#if selectedListIds.size > 0}
						<span class="font-normal tabular-nums opacity-70">
							with {formatCount(selectedContactCount)}
							{selectedContactCount === 1 ? 'contact' : 'contacts'}
						</span>
					{/if}
				</Button>
			{:else}
				<span class="flex items-center gap-1 text-sm text-grey-900">
					<Icon name="custom-credits" class="text-[14px] text-credits-800" />
					<span class="tabular-nums">up to {creditsPerPerson * selectedContactCount}</span>
					credits
				</span>
				<Button disabled={!canStart} onclick={start}>
					<Icon name="auto_awesome" class="opacity-75" />
					Start enrichment
				</Button>
			{/if}
		</div>
	</footer>
</div>

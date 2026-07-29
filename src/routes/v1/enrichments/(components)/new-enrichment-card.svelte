<script lang="ts">
	import logo from '$lib/assets/logo.svg';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import type { EnrichmentJob } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import EnrichmentWizard, { type WizardKind } from './enrichment-wizard.svelte';

	/**
	 * The Search home card, repurposed: starter cards for each enrichment
	 * type which navigate inside the card to the wizard (type step skipped,
	 * since picking a card *is* the type choice).
	 */
	let { onStarted }: { onStarted?: (job: EnrichmentJob) => void } = $props();

	let wizard = $state<{ kind: WizardKind; mode: 'manual' | 'csv' } | null>(null);

	const STARTER_CARDS: Array<{
		kind: WizardKind | 'crm';
		icon: string;
		chip: string;
		title: string;
		description: string;
	}> = [
		{
			kind: 'contact-info',
			icon: 'auto_awesome',
			chip: 'bg-brand-100 text-brand-600',
			title: 'Find mobile numbers & emails',
			description:
				'Enter names, companies or social URLs, get verified phone numbers, emails and complete B2B profile.'
		},
		{
			kind: 'reverse-lookup',
			icon: 'person_search',
			chip: 'bg-pink-100 text-pink-500',
			title: 'Lookup people behind emails',
			description:
				'Get the full B2B contact and company profile behind any email — work or personal.'
		},
		{
			kind: 'crm',
			icon: 'folder_shared',
			chip: 'bg-orange-100 text-orange-500',
			title: 'Refresh CRM data',
			description:
				'Enrich stale records in your CRM with the latest contact information and B2B profile data.'
		}
	];
</script>

<div
	class={cn(
		'flex w-full max-w-[840px] flex-col items-center gap-8 rounded-[20px] border border-grey-200 bg-white shadow-[0px_12px_32px_-16px_rgba(3,7,18,0.15)]',
		wizard ? 'px-8 py-8' : 'px-6 pt-12 pb-6'
	)}
>
	{#if wizard}
		<div class="w-full max-w-xl">
			<EnrichmentWizard
				initialKind={wizard.kind}
				initialInputMode={wizard.mode}
				onExit={() => (wizard = null)}
				onStarted={(job) => {
					wizard = null;
					onStarted?.(job);
				}}
			/>
		</div>
	{:else}
		<header class="flex w-full max-w-[600px] flex-col items-center gap-6">
			<span
				class="flex size-10 items-center justify-center rounded-lg border border-grey-200 bg-white shadow-2xs"
			>
				<img src={logo} alt="FullEnrich" class="size-6" />
			</span>
			<div class="flex flex-col gap-1.5 text-center">
				<h1 class="text-xl font-medium text-grey-900">Start a new enrichment</h1>
				<p class="text-sm leading-normal font-light text-grey-700">
					Enrich people you already have — enter them manually, upload a<br />
					CSV file, or connect your CRM.
				</p>
			</div>
		</header>

		<div class="grid w-full grid-cols-3 gap-3">
			{#each STARTER_CARDS as card (card.kind)}
				{@const startable = card.kind !== 'crm'}
				<article
					class={cn(
						'relative flex min-h-32 flex-col items-start gap-3 rounded-xl border border-grey-200 bg-white p-4 shadow-xs',
						startable ? 'transition-colors hover:bg-muted' : 'opacity-75'
					)}
				>
					<span class={`flex size-6 items-center justify-center rounded-sm ${card.chip}`}>
						<Icon name={card.icon} class="text-[18px]" />
					</span>
					{#if !startable}
						<span
							class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-grey-200 bg-grey-50 px-1.5 text-xs font-medium text-grey-600"
						>
							Coming soon
						</span>
					{/if}
					<div class="flex flex-col gap-1">
						<h2 class="text-sm font-medium text-grey-900">{card.title}</h2>
						<p class="text-xs leading-relaxed text-grey-700">{card.description}</p>
					</div>
					<div class="mt-auto flex flex-wrap items-center gap-1.5">
						{#if startable}
							<button
								type="button"
								class="flex h-6 cursor-pointer items-center gap-1 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
								onclick={() => (wizard = { kind: card.kind as WizardKind, mode: 'manual' })}
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name="edit" class="text-[14px] text-grey-600 opacity-50" />
								</span>
								<span class="text-xs font-medium text-grey-950">Enter manually</span>
							</button>
							<button
								type="button"
								class="flex h-6 cursor-pointer items-center gap-1 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
								onclick={() => (wizard = { kind: card.kind as WizardKind, mode: 'csv' })}
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name="upload" class="text-[14px] text-grey-600 opacity-50" />
								</span>
								<span class="text-xs font-medium text-grey-950">Upload file</span>
							</button>
						{:else}
							<button
								type="button"
								disabled
								class="flex h-6 cursor-not-allowed items-center gap-1 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs"
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name="power" class="text-[14px] text-grey-600 opacity-50" />
								</span>
								<span class="text-xs font-medium text-grey-950">Connect HubSpot or Salesforce</span>
							</button>
						{/if}
					</div>
				</article>
			{/each}
		</div>
	{/if}
</div>

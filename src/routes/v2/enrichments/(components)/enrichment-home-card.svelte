<script lang="ts">
	import logo from '$lib/assets/logo.svg';
	import Icon from '$lib/components/ui/icon/icon.svelte';

	// The startable enrichment cards link to the new-enrichment wizard
	// (whole card → manual input, "Upload file" badge → CSV input).
	const ENRICHMENT_CARDS = [
		{
			kind: 'contact-info',
			icon: 'auto_awesome',
			chip: 'bg-brand-100 text-brand-600',
			title: 'Find mobile numbers & emails',
			description:
				'Enter names, companies or social URLs, get verified phone numbers, emails and complete B2B profile.',
			action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			kind: 'reverse-lookup',
			icon: 'person_search',
			chip: 'bg-pink-100 text-pink-500',
			title: 'Lookup people behind emails',
			description:
				'Get the full B2B contact and company profile behind any email — work or personal.',
			action: { icon: 'upload', label: 'Upload file' },
			isNew: false
		},
		{
			// CRM is a teaser everywhere — never clickable.
			kind: null,
			icon: 'folder_shared',
			chip: 'bg-orange-100 text-orange-500',
			title: 'Refresh CRM data',
			description:
				'Enrich stale records in your CRM with the latest contact information and B2B profile data.',
			action: { icon: 'power', label: 'Connect HubSpot or Salesforce' },
			isNew: true
		}
	];

	function enrichmentHref(kind: string, input: 'manual' | 'csv'): string {
		return `/v2/enrichments/new?kind=${kind}${input === 'csv' ? '&input=csv' : ''}`;
	}
</script>

<div class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 px-12 py-6">
	<div
		class="flex w-full max-w-[840px] flex-col items-center gap-8 rounded-[20px] border border-grey-200 bg-white px-6 pt-12 pb-6 shadow-[0px_12px_32px_-16px_rgba(3,7,18,0.15)]"
	>
		<header class="flex w-full max-w-[600px] flex-col items-center gap-6">
			<span
				class="flex size-10 items-center justify-center rounded-lg border border-grey-200 bg-white shadow-2xs"
			>
				<img src={logo} alt="FullEnrich" class="size-6" />
			</span>
			<div class="flex flex-col gap-1.5 text-center">
				<h1 class="text-xl font-medium text-grey-900">Start a new enrichment</h1>
				<p class="text-sm leading-normal font-light text-grey-700">
					Get verified phone numbers, emails & complete B2B profiles<br />
					for the leads you already have.
				</p>
			</div>
		</header>

		<div class="flex w-full flex-col items-center gap-6">
			<!-- Enrichment starters, linking into the new-enrichment wizard -->
			<div class="grid w-full grid-cols-3 gap-3">
				{#each ENRICHMENT_CARDS as card (card.title)}
					<article
						class="relative flex min-h-32 flex-col items-start gap-3 rounded-xl border border-grey-200 bg-white p-4 shadow-xs hover:bg-muted"
					>
						{#if card.kind}
							<!-- Stretched link: the whole card starts the manual flow. -->
							<a href={enrichmentHref(card.kind, 'manual')} class="absolute inset-0 rounded-xl">
								<span class="sr-only">{card.title}</span>
							</a>
						{/if}
						<span class={`flex size-6 items-center justify-center rounded-sm ${card.chip}`}>
							<Icon name={card.icon} class="text-[18px]" />
						</span>
						{#if card.isNew}
							<span
								class="absolute top-[15px] right-[15px] flex h-5 items-center gap-0.5 rounded-full border border-brand-200 bg-brand-50 px-1.5 text-xs font-medium text-brand-800"
							>
								<Icon name="auto_awesome" class="text-[10px]" />
								New
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<h2 class="text-sm font-medium text-grey-900">{card.title}</h2>
							<p class="text-xs leading-relaxed text-grey-700">{card.description}</p>
						</div>
						{#if card.kind}
							<a
								href={enrichmentHref(card.kind, 'csv')}
								class="relative z-10 flex h-6 items-center gap-0 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name={card.action.icon} class="text-[14px] text-grey-600" />
								</span>
								<span class="text-xs font-medium text-grey-950">{card.action.label}</span>
							</a>
						{:else}
							<button
								type="button"
								class="flex h-6 items-center gap-0 rounded-full border border-grey-200 bg-white pr-1.5 pl-1 shadow-2xs transition-colors hover:bg-grey-50"
							>
								<span class="flex size-5 items-center justify-center">
									<Icon name={card.action.icon} class="text-[14px] text-grey-600" />
								</span>
								<span class="text-xs font-medium text-grey-950">{card.action.label}</span>
							</button>
						{/if}
					</article>
				{/each}
			</div>

			<!-- Pointer to the Search page for people without leads yet. -->
			<p class="text-sm font-light text-grey-700">
				Looking for prospects?
				<a
					href="/v2/search"
					class="inline-flex items-center gap-0.5 font-normal text-brand-600 hover:underline"
				>
					Browse our 500M+ people database
					<Icon name="arrow_forward" class="text-[14px]" />
				</a>
			</p>
		</div>
	</div>
	<span class="h-1 w-19 rounded-full bg-white"></span>
</div>

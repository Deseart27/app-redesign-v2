<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { cn } from '$lib/utils';
	import {
		CRM_ENRICHMENT_KINDS,
		type CrmEnrichmentKind
	} from '../../../(components)/crm-enrichment-kinds';
	import { gotoJobLeads } from '../../../(components)/enrichments-state.svelte';
	import { TYPE_OPTIONS } from '../../../(components)/enrichment-types';
	import CrmEnrichmentWizard from '../../../crm/(components)/crm-enrichment-wizard.svelte';
	import EnrichmentWizard, { type WizardKind } from '../../(components)/enrichment-wizard.svelte';

	// Inline flow (prototype setting "New enrichment flow"): each enrichment
	// type gets its own page, reached from the starter cards on the
	// enrichments home. The dialog flow never links here.
	const kind = $derived.by<WizardKind | 'crm' | null>(() => {
		const value = page.params.kind;
		return value === 'contact-info' || value === 'reverse-lookup' || value === 'crm' ? value : null;
	});
	const inputMode = $derived(page.url.searchParams.get('input') === 'csv' ? 'csv' : 'manual');
	const typeOption = $derived(TYPE_OPTIONS.find((option) => option.value === kind));

	// The CRM wizard's kind (one-shot / scheduled / automatic), switchable
	// from the header — carried by ?crm= like the dialog flow, so switching
	// keeps the criteria entered so far and the back button works.
	const crmKind = $derived.by<CrmEnrichmentKind>(() => {
		const value = page.url.searchParams.get('crm');
		return CRM_ENRICHMENT_KINDS.some((card) => card.kind === value)
			? (value as CrmEnrichmentKind)
			: 'one-shot';
	});

	/** Same-page href that presets the CRM kind (one-shot is the default). */
	function crmKindHref(target: CrmEnrichmentKind): string {
		const params = new URLSearchParams(page.url.search);
		if (target === 'one-shot') params.delete('crm');
		else params.set('crm', target);
		const query = params.toString();
		return `/v1/enrichments/new/crm${query ? `?${query}` : ''}`;
	}

	/** Segment names — the CRM cards' titles minus "New … enrichment". */
	const CRM_KIND_LABELS: Record<CrmEnrichmentKind, string> = {
		'one-shot': 'One-shot',
		scheduled: 'Scheduled',
		automatic: 'Automatic'
	};

	// Unknown types fall back to the enrichments home.
	$effect(() => {
		if (!kind) goto('/v1/enrichments', { replaceState: true });
	});
</script>

<svelte:head>
	<title>{typeOption ? `${typeOption.label} — FullEnrich` : 'New enrichment — FullEnrich'}</title>
</svelte:head>

<!-- Same page shell as the enrichments home (see ../+page.svelte). -->
<div
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<div class="mx-auto flex w-full max-w-[880px] flex-col gap-5 px-6 py-12">
			<header class="flex items-center gap-3">
				<Button variant="ghost" size="icon" aria-label="Back to enrichments" href="/v1/enrichments">
					<Icon name="arrow_back" class="text-[18px] text-fe-grey-700" />
				</Button>
				{#if typeOption}
					<span class={cn('flex size-6 items-center justify-center rounded-sm', typeOption.chip)}>
						<Icon name={typeOption.icon} class="text-[16px]" />
					</span>
					<h1 class="text-lg font-medium text-fe-grey-950">{typeOption.label}</h1>
				{/if}

				{#if kind === 'crm'}
					<!-- How the enrichment runs — same three kinds as the CRM
					     home's starter cards, switchable without losing the
					     criteria entered so far. -->
					<nav
						aria-label="CRM enrichment kind"
						class="ml-auto flex items-center gap-0.5 rounded-lg border border-border bg-fe-grey-50 p-0.5"
					>
						{#each CRM_ENRICHMENT_KINDS as option (option.kind)}
							{@const selected = option.kind === crmKind}
							<a
								href={crmKindHref(option.kind)}
								data-sveltekit-noscroll
								aria-current={selected ? 'true' : undefined}
								class={cn(
									'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
									selected
										? 'bg-white text-fe-grey-950 shadow-xs'
										: 'text-fe-grey-600 hover:text-fe-grey-900'
								)}
							>
								<Icon name={option.icon} class="text-[14px]" />
								{CRM_KIND_LABELS[option.kind]}
							</a>
						{/each}
					</nav>
				{/if}
			</header>

			<!-- The wizards bring their own steps header and actions footer —
			     flat rows sharing this card with the content. -->
			<section class="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
				{#if kind === 'crm'}
					<!-- Opens the first started job's people; scheduled/automatic
					     creations start nothing, so they land on the home. -->
					<CrmEnrichmentWizard
						kind={crmKind}
						onStarted={(jobs) => (jobs[0] ? goto(`/v1/enrichments/${jobs[0].id}`) : goto('/v1/enrichments'))}
					/>
				{:else if kind}
					<EnrichmentWizard
						initialKind={kind}
						initialInputMode={inputMode}
						onStarted={(job) => goto(`/v1/enrichments/${job.id}`)}
					/>
				{/if}
			</section>
		</div>
	</div>
</div>

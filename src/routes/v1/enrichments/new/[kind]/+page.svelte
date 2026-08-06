<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { cn } from '$lib/utils';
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
					<Icon name="arrow_back" class="text-[18px] text-grey-700" />
				</Button>
				{#if typeOption}
					<span class={cn('flex size-6 items-center justify-center rounded-sm', typeOption.chip)}>
						<Icon name={typeOption.icon} class="text-[16px]" />
					</span>
					<h1 class="text-lg font-medium text-grey-950">{typeOption.label}</h1>
				{/if}
			</header>

			<!-- The wizards bring their own steps header and actions footer —
			     flat rows sharing this card with the content. -->
			<section class="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
				{#if kind === 'crm'}
					<!-- Opens the first started job's people, like the other kinds. -->
					<CrmEnrichmentWizard onStarted={(jobs) => gotoJobLeads(jobs[0])} />
				{:else if kind}
					<EnrichmentWizard
						initialKind={kind}
						initialInputMode={inputMode}
						onStarted={gotoJobLeads}
					/>
				{/if}
			</section>
		</div>
	</div>
</div>

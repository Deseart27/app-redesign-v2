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
	import CrmEnrichmentWizard from '../../(components)/crm-enrichment-wizard.svelte';

	// Inline flow (prototype setting "New enrichment flow"): each CRM
	// enrichment kind gets its own page, reached from the starter cards on
	// the CRM home — mirroring /v1/enrichments/new/[kind]. The dialog flow
	// never links here.
	const kind = $derived.by<CrmEnrichmentKind | null>(() => {
		const value = page.params.kind;
		return CRM_ENRICHMENT_KINDS.some((card) => card.kind === value)
			? (value as CrmEnrichmentKind)
			: null;
	});
	const meta = $derived(CRM_ENRICHMENT_KINDS.find((card) => card.kind === kind));

	// Unknown kinds fall back to the CRM home.
	$effect(() => {
		if (!kind) goto('/v1/crm', { replaceState: true });
	});
</script>

<svelte:head>
	<title>{meta ? `${meta.title} — FullEnrich` : 'New CRM enrichment — FullEnrich'}</title>
</svelte:head>

<!-- The CRM layout provides the page card shell (same as the simple home). -->
<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
	<div class="mx-auto flex w-full max-w-[880px] flex-col gap-5 px-6 py-12">
		<header class="flex items-center gap-3">
			<Button variant="ghost" size="icon" aria-label="Back to CRM enrichments" href="/v1/crm">
				<Icon name="arrow_back" class="text-[18px] text-fe-grey-700" />
			</Button>
			{#if meta}
				<span class={cn('flex size-6 items-center justify-center rounded-sm', meta.chip)}>
					<Icon name={meta.icon} class="text-[16px]" />
				</span>
				<h1 class="text-lg font-medium text-fe-grey-950">{meta.title}</h1>
			{/if}
		</header>

		<!-- The wizard brings its own steps header and actions footer —
		     flat rows sharing this card with the content. -->
		<section class="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
			{#if kind}
				<!-- Opens the first started job's people; scheduled creations
				     start nothing, so they land back on the CRM home. -->
				<CrmEnrichmentWizard
					{kind}
					onStarted={(jobs) => (jobs[0] ? gotoJobLeads(jobs[0]) : goto('/v1/crm'))}
				/>
			{/if}
		</section>
	</div>
</div>

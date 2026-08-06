<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { adoptCrmJobsAsLeadImports, db, jobUpdatedAt } from '$lib/data/contacts.svelte';
	import EnrichmentJobRow from '../../enrichments/(components)/enrichment-job-row.svelte';
	import CrmEnrichmentWizard from './crm-enrichment-wizard.svelte';

	// DRAFT — unrouted. This simple CRM home (history + wizard) was the
	// 'simple' page variant; the CRM tab now always shows the advanced
	// design, and CRM enrichments start from the Enrichments tab instead.
	// Kept around to revisit later — see CRM_DESIGNS in
	// prototype-settings.svelte.ts.

	// In this variant every run is a lead import: adopt any mirror-style CRM
	// runs (the full variant's kind) so all rows open in the Lists views.
	adoptCrmJobsAsLeadImports();

	// The simple CRM variant: one enrichments-style page — a history of CRM
	// runs and a wizard to start new ones from HubSpot lists. The wizard
	// lives in the URL (?new) so the back button closes it.
	const wizardOpen = $derived(page.url.searchParams.has('new'));

	function openWizard() {
		goto('/v1/crm?new', { noScroll: true, keepFocus: true });
	}

	function closeWizard() {
		goto('/v1/crm', { noScroll: true, keepFocus: true });
	}

	// Every HubSpot-sourced run belongs here — mirror runs from the full CRM
	// variant and list imports started from this page alike.
	const crmJobs = $derived(
		db.enrichments
			.filter((job) => job.source === 'HubSpot')
			.toSorted((a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime())
	);
</script>

<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
	<div class="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-6 py-12">
		<header class="flex items-center justify-between gap-2">
			<h1 class="text-xl font-medium text-grey-950">CRM enrichments</h1>
			{#if !wizardOpen}
				<Button size="sm" onclick={openWizard}>
					<Icon name="add" class="opacity-75" />
					New CRM enrichment
				</Button>
			{/if}
		</header>

		{#if wizardOpen}
			<!-- Inline wizard, replacing the history — same card look as the
			     Enrichments page. Starting the run closes it; the new jobs show
			     up at the top of the table below. -->
			<section
				class="overflow-hidden rounded-xl border border-border bg-white shadow-xs"
				in:fly={{ y: 8, duration: 250, easing: cubicOut }}
			>
				<CrmEnrichmentWizard onExit={closeWizard} onStarted={closeWizard} />
			</section>
		{:else if crmJobs.length === 0}
			<Empty.Root class="rounded-xl border border-border">
				<Empty.Header>
					<Empty.Title class="text-base">No CRM enrichments yet</Empty.Title>
					<Empty.Description class="text-sm">
						Refresh your HubSpot records with verified numbers, emails and B2B profile data.
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button size="sm" onclick={openWizard}>
						<Icon name="add" class="opacity-75" />
						New CRM enrichment
					</Button>
				</Empty.Content>
			</Empty.Root>
		{:else}
			<div
				class="flex flex-col divide-y divide-grey-100 rounded-xl border border-border bg-white shadow-xs"
				in:fly={{ y: 8, duration: 250, easing: cubicOut }}
			>
				{#each crmJobs as job (job.id)}
					<EnrichmentJobRow {job} />
				{/each}
			</div>
		{/if}
	</div>
</div>

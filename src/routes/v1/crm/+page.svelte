<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import * as Empty from '$lib/components/ui/empty';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { db, jobLeadsPath } from '$lib/data/contacts.svelte';
	import { CRM_CONTACTS } from '$lib/data/crm.svelte';
	import CrmAutomations from '../enrichments/(components)/crm-automations.svelte';
	import CrmWizard from '../enrichments/(components)/crm-wizard.svelte';
	import EnrichmentJobRow from '../enrichments/(components)/enrichment-job-row.svelte';

	// The home of CRM enrichments: automations on top, run history below,
	// and the wizard opening in place via ?new. Shares the wizard,
	// automations and job-row machinery with the Enrichments page.

	const wizardOpen = $derived(page.url.searchParams.has('new'));
	function closeWizard() {
		goto('/v1/crm', { noScroll: true, keepFocus: true });
	}

	const crmJobs = $derived(
		db.enrichments
			.filter((job) => job.type === 'crm')
			.toSorted((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
	);
</script>

<svelte:head>
	<title>CRM Enrichments — FullEnrich</title>
</svelte:head>

<!-- --page-offset = surrounding chrome, set by the v1 layout per nav design
     (68px navbar: 56px top nav + 12px bottom margin; 24px sidebar). -->
<div
	class="mb-3 flex h-[calc(100dvh-var(--page-offset,68px))] overflow-clip rounded-xl border border-border bg-white shadow-xs"
>
	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<div class="mx-auto flex w-full max-w-[880px] flex-col gap-10 px-6 py-12">
			<section class="flex flex-col gap-4">
				<header class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-3">
						<h1 class="text-xl font-medium text-grey-950">CRM Enrichments</h1>
						<Badge size="sm" variant="green" class="gap-1">
							<span class="size-1.5 rounded-full bg-green-500"></span>
							HubSpot connected
						</Badge>
						<span class="text-xs text-grey-600">{CRM_CONTACTS.length} contacts synced</span>
					</div>
					{#if !wizardOpen}
						<Button size="sm" href="/v1/crm?new" data-sveltekit-noscroll>
							<Icon name="add" class="text-[16px] opacity-75" />
							New CRM enrichment
						</Button>
					{/if}
				</header>

				{#if wizardOpen}
					<section
						class="overflow-hidden rounded-xl border border-border bg-white shadow-xs"
						in:fly={{ y: 8, duration: 250, easing: cubicOut }}
					>
						<CrmWizard
							onExit={closeWizard}
							onStarted={(job) => goto(jobLeadsPath(job))}
							onAutomationCreated={closeWizard}
						/>
					</section>
				{/if}
			</section>

			{#if !wizardOpen}
				<CrmAutomations />

				<section class="flex flex-col gap-4" in:fly={{ y: 8, duration: 250, easing: cubicOut }}>
					<header class="flex items-center justify-between gap-2">
						<h2 class="text-base font-medium text-grey-950">Run history</h2>
					</header>

					{#if crmJobs.length === 0}
						<Empty.Root class="rounded-xl border border-border">
							<Empty.Header>
								<Empty.Title class="text-base">No CRM enrichments yet</Empty.Title>
								<Empty.Description class="text-sm">
									Start one — one-shot, scheduled or automatic.
								</Empty.Description>
							</Empty.Header>
							<Empty.Content>
								<Button size="xs" variant="outline" href="/v1/crm?new" data-sveltekit-noscroll>
									<Icon name="add" class="text-[16px] opacity-60" />
									New CRM enrichment
								</Button>
							</Empty.Content>
						</Empty.Root>
					{:else}
						<div
							class="flex flex-col divide-y divide-grey-100 rounded-xl border border-border bg-white shadow-xs"
						>
							{#each crmJobs as job (job.id)}
								<EnrichmentJobRow {job} />
							{/each}
						</div>
					{/if}
				</section>
			{/if}
		</div>
	</div>
</div>

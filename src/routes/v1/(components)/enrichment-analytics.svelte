<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		db,
		emailStatus,
		fieldAttempted,
		phoneStatus,
		type Contact
	} from '$lib/data/contacts.svelte';
	import StatDonut from '../leads/(components)/stat-donut.svelte';
	import { enrichmentUi } from './enrichments-state.svelte';

	// Contacts the stats describe: the open list (or all people),
	// narrowed by the active job filter so the donuts follow the table.
	const scopeContacts = $derived.by(() => {
		const listId = page.params.listId;
		const jobId = enrichmentUi.selectedJobId;
		return db.contacts.filter(
			(contact) =>
				(!listId || contact.listIds.includes(listId)) &&
				(!jobId || contact.enrichmentIds.includes(jobId))
		);
	});

	// Donuts only describe people an enrichment actually tried that field on —
	// "Not found" means enriched with no result, never "not enriched yet".
	function emailResultsFor(contacts: Contact[], field: 'workEmail' | 'personalEmail') {
		const results = { total: 0, valid: 0, catchAll: 0, invalid: 0, notFound: 0 };
		for (const contact of contacts) {
			if (!fieldAttempted(contact, field)) continue;
			results.total++;
			const status = emailStatus(contact, field);
			if (status === null) results.notFound++;
			else if (status === 'valid') results.valid++;
			else if (status === 'catch-all') results.catchAll++;
			else results.invalid++;
		}
		return results;
	}

	const workEmailResults = $derived(emailResultsFor(scopeContacts, 'workEmail'));
	const personalEmailResults = $derived(emailResultsFor(scopeContacts, 'personalEmail'));

	const phoneResults = $derived.by(() => {
		const results = { total: 0, mobile: 0, landline: 0, notFound: 0 };
		for (const contact of scopeContacts) {
			if (!fieldAttempted(contact, 'mobileNumber')) continue;
			results.total++;
			const status = phoneStatus(contact);
			if (status === null) results.notFound++;
			else if (status === 'mobile') results.mobile++;
			else results.landline++;
		}
		return results;
	});
</script>

<!-- Results — a field's section only exists once someone was enriched for it. -->
{#if phoneResults.total > 0}
	<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
		<div class="flex flex-col gap-2">
			<h3
				class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
			>
				<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-brand-100">
					<Icon name="custom-phone" class="text-[11px]" />
				</span>
				Mobile numbers
			</h3>
			<div class="px-2.5">
				<StatDonut
					total={phoneResults.total}
					segments={[
						{ label: 'Found', count: phoneResults.mobile, color: 'var(--color-green-500)' },
						{
							label: 'Landline',
							count: phoneResults.landline,
							color: 'var(--color-yellow-500)'
						},
						{ label: 'Not found', count: phoneResults.notFound, color: 'var(--grey-300)' }
					]}
				/>
			</div>
		</div>
	</section>
{/if}

{#if workEmailResults.total > 0}
	<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
		<div class="flex flex-col gap-2">
			<h3
				class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
			>
				<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-pink-100">
					<Icon name="custom-work_email" class="text-[11px]" />
				</span>
				Work emails
			</h3>
			<div class="px-2.5">
				<StatDonut
					total={workEmailResults.total}
					segments={[
						{ label: 'Valid', count: workEmailResults.valid, color: 'var(--color-green-500)' },
						{
							label: 'Catch-all',
							count: workEmailResults.catchAll,
							color: 'var(--color-yellow-500)'
						},
						{
							label: 'Invalid',
							count: workEmailResults.invalid,
							color: 'var(--color-red-400)'
						},
						{ label: 'Not found', count: workEmailResults.notFound, color: 'var(--grey-300)' }
					]}
				/>
			</div>
		</div>
	</section>
{/if}

{#if personalEmailResults.total > 0}
	<section class="flex shrink-0 flex-col gap-6 border-b border-grey-200 px-2 py-4">
		<div class="flex flex-col gap-2">
			<h3
				class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
			>
				<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-blue-100">
					<Icon name="custom-personal_email" class="text-[11px]" />
				</span>
				Personal emails
			</h3>
			<div class="px-2.5">
				<StatDonut
					total={personalEmailResults.total}
					segments={[
						{
							label: 'Valid',
							count: personalEmailResults.valid,
							color: 'var(--color-green-500)'
						},
						{
							label: 'Catch-all',
							count: personalEmailResults.catchAll,
							color: 'var(--color-yellow-500)'
						},
						{
							label: 'Invalid',
							count: personalEmailResults.invalid,
							color: 'var(--color-red-400)'
						},
						{
							label: 'Not found',
							count: personalEmailResults.notFound,
							color: 'var(--grey-300)'
						}
					]}
				/>
			</div>
		</div>
	</section>
{/if}

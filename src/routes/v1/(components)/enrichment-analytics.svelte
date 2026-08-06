<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		emailStatus,
		fieldAttempted,
		phoneStatus,
		type Contact
	} from '$lib/data/contacts.svelte';
	import StatDonut from '../leads/(components)/stat-donut.svelte';
	import { getSurface } from '../leads/(components)/surface';
	import { enrichmentUi } from './enrichments-state.svelte';

	/**
	 * Enrichment result donuts for the current scope. `layout` picks between
	 * the stacked sidebar sections and the horizontal strip rendered under
	 * the table header in the "Stats in table header" design.
	 */
	let { layout = 'sidebar' }: { layout?: 'sidebar' | 'header' } = $props();

	const surface = getSurface();

	interface Segment {
		label: string;
		count: number;
		color: string;
	}

	interface Metric {
		key: string;
		label: string;
		icon: string;
		iconBg: string;
		total: number;
		segments: Segment[];
	}

	// Contacts the stats describe: the open list (or all people),
	// narrowed by the active job filter so the charts follow the table.
	const scopeContacts = $derived.by(() => {
		const listId = page.params.listId;
		const jobId = enrichmentUi.selectedJobId;
		return surface.contacts.filter(
			(contact) =>
				(!listId || contact.listIds.includes(listId)) &&
				(!jobId || contact.enrichmentIds.includes(jobId))
		);
	});

	// Only people an enrichment actually tried that field on —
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

	function emailSegments(results: ReturnType<typeof emailResultsFor>): Segment[] {
		return [
			{ label: 'Valid', count: results.valid, color: 'var(--color-green-500)' },
			{ label: 'Catch-all', count: results.catchAll, color: 'var(--color-yellow-500)' },
			{ label: 'Invalid', count: results.invalid, color: 'var(--color-red-400)' },
			{ label: 'Not found', count: results.notFound, color: 'var(--grey-300)' }
		];
	}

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

	const metrics = $derived.by(() => {
		const result: Metric[] = [];

		if (phoneResults.total > 0) {
			result.push({
				key: 'phone',
				label: 'Mobile numbers',
				icon: 'custom-phone',
				iconBg: 'bg-brand-100',
				total: phoneResults.total,
				segments: [
					{ label: 'Found', count: phoneResults.mobile, color: 'var(--color-green-500)' },
					{ label: 'Landline', count: phoneResults.landline, color: 'var(--color-yellow-500)' },
					{ label: 'Not found', count: phoneResults.notFound, color: 'var(--grey-300)' }
				]
			});
		}

		const workEmailResults = emailResultsFor(scopeContacts, 'workEmail');
		if (workEmailResults.total > 0) {
			result.push({
				key: 'work-email',
				label: 'Work emails',
				icon: 'custom-work_email',
				iconBg: 'bg-pink-100',
				total: workEmailResults.total,
				segments: emailSegments(workEmailResults)
			});
		}

		const personalEmailResults = emailResultsFor(scopeContacts, 'personalEmail');
		if (personalEmailResults.total > 0) {
			result.push({
				key: 'personal-email',
				label: 'Personal emails',
				icon: 'custom-personal_email',
				iconBg: 'bg-blue-100',
				total: personalEmailResults.total,
				segments: emailSegments(personalEmailResults)
			});
		}

		return result;
	});
</script>

{#snippet metricTitle(metric: Metric)}
	<h3
		class="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
	>
		<span
			class="flex size-4 shrink-0 items-center justify-center rounded-[4px] {metric.iconBg}"
		>
			<Icon name={metric.icon} class="text-[11px]" />
		</span>
		{metric.label}
	</h3>
{/snippet}

{#if layout === 'header'}
	<!-- Floating cards sharing the leads header's container (the header
	     renders without its divider; this strip draws it instead, so the
	     line under the title row survives even with no metrics). -->
	<div class="shrink-0 border-b border-border">
		{#if metrics.length > 0}
			<div class="grid grid-cols-3 gap-3 px-3 pb-3">
				{#each metrics as metric (metric.key)}
					<!-- justify-between pins the donut to the bottom, so donuts line
					     up across cards whose legends have fewer rows. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-xs"
					>
						{@render metricTitle(metric)}
						<StatDonut total={metric.total} segments={metric.segments} />
					</div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	{#each metrics as metric (metric.key)}
		<section class="flex shrink-0 flex-col gap-6 border-b border-border px-2 py-4">
			<div class="flex flex-col gap-2">
				<div class="px-2.5 pb-2">
					{@render metricTitle(metric)}
				</div>
				<div class="px-2.5">
					<StatDonut total={metric.total} segments={metric.segments} />
				</div>
			</div>
		</section>
	{/each}
{/if}

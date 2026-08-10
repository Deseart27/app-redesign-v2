<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import {
		emailStatus,
		fieldAttempted,
		fieldPending,
		formatCount,
		phoneStatus,
		type Contact
	} from '$lib/data/contacts.svelte';
	import StatDonut from '../leads/(components)/stat-donut.svelte';
	import { getSurface } from '../leads/(components)/surface';
	import { ENRICH_FIELDS, type EnrichField } from './enrich-fields';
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
		field: EnrichField;
		label: string;
		icon: string;
		iconBg: string;
		total: number;
		/** People in view a running job is still trying this field on. */
		pending: number;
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
			{ label: 'Not found', count: results.notFound, color: 'var(--fe-grey-300)' }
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

	// A running job still trying the field on people in view — the empty
	// card then reads "finding…" instead of prompting a (redundant) run.
	function pendingCount(field: EnrichField): number {
		return scopeContacts.filter((contact) => fieldPending(contact, field)).length;
	}

	const metrics = $derived.by(() => {
		const workEmailResults = emailResultsFor(scopeContacts, 'workEmail');
		const personalEmailResults = emailResultsFor(scopeContacts, 'personalEmail');

		const result: Metric[] = [
			{
				key: 'phone',
				field: 'mobileNumber',
				label: 'Mobile numbers',
				icon: 'custom-phone',
				iconBg: 'bg-fe-brand-100',
				total: phoneResults.total,
				pending: pendingCount('mobileNumber'),
				segments: [
					{ label: 'Found', count: phoneResults.mobile, color: 'var(--color-green-500)' },
					{ label: 'Landline', count: phoneResults.landline, color: 'var(--color-yellow-500)' },
					{ label: 'Not found', count: phoneResults.notFound, color: 'var(--fe-grey-300)' }
				]
			},
			{
				key: 'work-email',
				field: 'workEmail',
				label: 'Work emails',
				icon: 'custom-work_email',
				iconBg: 'bg-pink-100',
				total: workEmailResults.total,
				pending: pendingCount('workEmail'),
				segments: emailSegments(workEmailResults)
			},
			{
				key: 'personal-email',
				field: 'personalEmail',
				label: 'Personal emails',
				icon: 'custom-personal_email',
				iconBg: 'bg-blue-100',
				total: personalEmailResults.total,
				pending: pendingCount('personalEmail'),
				segments: emailSegments(personalEmailResults)
			}
		];

		return result;
	});

	// The sidebar only stacks sections with results; the header strip keeps
	// all three cards, showing a prompt for fields not enriched yet.
	const visibleMetrics = $derived(
		layout === 'header' ? metrics : metrics.filter((metric) => metric.total > 0)
	);

	function fieldMeta(field: EnrichField) {
		return ENRICH_FIELDS.find((candidate) => candidate.key === field)!;
	}

	// One-click prompt on an empty card: enrich the people in view for just
	// that field — same job + toast as the header's bulk Enrich menu.
	function startFieldEnrichment(metric: Metric) {
		const contacts = scopeContacts;
		const job = surface.startEnrichment(contacts, [metric.field], page.params.listId);
		toast.success(
			`Enrichment started on ${contacts.length} ${contacts.length === 1 ? 'person' : 'people'}`,
			{
				action: { label: 'View job', onClick: () => (enrichmentUi.selectedJobId = job.id) }
			}
		);
	}
</script>

{#snippet metricTitle(metric: Metric)}
	<h3
		class="flex items-center gap-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
	>
		<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] {metric.iconBg}">
			<Icon name={metric.icon} class="text-[11px]" />
		</span>
		{metric.label}
		{#if metric.pending > 0}
			<!-- A running job is still working on this field. -->
			<Spinner class="size-3 shrink-0 text-primary" />
		{/if}
	</h3>
{/snippet}

{#if layout === 'header'}
	<!-- Floating cards sharing the leads header's container (the header
	     renders without its divider; this strip draws it instead). All three
	     fields keep a card — un-enriched ones prompt to enrich. -->
	<div class="shrink-0 border-b border-border">
		<div class="grid grid-cols-3 gap-3 px-3 pb-3">
			{#each visibleMetrics as metric (metric.key)}
				{#if metric.total > 0}
					<!-- justify-between pins the donut to the bottom, so donuts line
					     up across cards whose legends have fewer rows. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-xs"
					>
						{@render metricTitle(metric)}
						<StatDonut total={metric.total} segments={metric.segments} />
					</div>
				{:else if metric.pending > 0}
					<!-- No results yet, but a running job is on it — no prompt to
					     start a (redundant) run while it's in progress. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-xs"
					>
						{@render metricTitle(metric)}
						<p class="text-xs text-fe-grey-600">
							Finding {metric.label.toLowerCase()} for {metric.pending}
							{metric.pending === 1 ? 'person' : 'people'} in this view — results will land here
							as they come in.
						</p>
					</div>
				{:else}
					{@const meta = fieldMeta(metric.field)}
					<!-- Not enriched yet: the card stays, prompting the run. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-dashed border-border bg-white px-4 py-3"
					>
						{@render metricTitle(metric)}
						<div class="flex flex-col items-start gap-2">
							<p class="text-xs text-fe-grey-600">
								No {metric.label.toLowerCase()} enriched yet
								{scopeContacts.length === 1 ? 'for the person' : 'for the people'} in this view.
							</p>
							<Button
								variant="outline"
								size="xs"
								disabled={scopeContacts.length === 0}
								onclick={() => startFieldEnrichment(metric)}
							>
								<!-- <Icon name={metric.icon} class="text-[13px]" /> -->
								{meta.cta}s
								<span class="font-normal text-fe-grey-600 tabular-nums">
									· {formatCount(meta.credits * scopeContacts.length)}
									{meta.credits * scopeContacts.length === 1 ? 'credit' : 'credits'}
								</span>
							</Button>
						</div>
					</div>
				{/if}
			{/each}
		</div>
	</div>
{:else}
	{#each visibleMetrics as metric (metric.key)}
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

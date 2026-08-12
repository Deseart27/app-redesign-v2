<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { page } from '$app/state';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		db,
		emailStatus,
		fieldAttempted,
		fieldPending,
		fieldValues,
		formatCount,
		hashString,
		phoneStatus,
		type Contact,
		type FieldStatus
	} from '$lib/data/contacts.svelte';
	import StatDonut from '../leads/(components)/stat-donut.svelte';
	import { getSurface } from '../leads/(components)/surface';
	import { ENRICH_FIELDS, type EnrichField } from './enrich-fields';
	import { enrichmentUi } from './enrichments-state.svelte';
	import { prototypeSettings } from './prototype-settings.svelte';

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

	/** One status row of the hover breakdown. */
	interface BreakdownRow {
		label: string;
		color: string;
		/** Every value the waterfall returned with this status, alternates included. */
		values: number;
		/** People whose best result has this status. */
		people: number;
	}

	// Prototype-only provider names for the breakdown footer chips — the
	// real app would list the actual waterfall members.
	const PHONE_PROVIDERS = ['ContactOut', 'Wiza', 'Kaspr'];
	const EMAIL_PROVIDERS = ['Hunter', 'Dropcontact', 'Prospeo'];

	/** The ratio card's second line — every enriched card gets one. */
	interface Callout {
		icon: string;
		iconClass: string;
		text: string;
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
		/** People who got a usable value — the ratio design's numerator. */
		found: number;
		/** What to report under the numbers; null only when nothing was found. */
		callout: Callout | null;
		/** What the waterfall returned, status by status — the hover tooltip. */
		breakdown: BreakdownRow[];
		/** What the run cost — charged on found results, like job summaries. */
		credits: number;
		/** Size of the biggest waterfall that tried this field on people in view. */
		sources: number;
		/** A few named waterfall members, chipped in the tooltip footer. */
		providers: string[];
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
		const results = { total: 0, mobile: 0, landline: 0, notFound: 0, discarded: 0 };
		for (const contact of scopeContacts) {
			if (!fieldAttempted(contact, 'mobileNumber')) continue;
			results.total++;
			const status = phoneStatus(contact);
			if (status === null) {
				results.notFound++;
				// Prototype-only: the mock data has no invalid phones, so a
				// stable share of the not-founds stand in for numbers that were
				// verified invalid and dropped before being returned.
				if (hashString(`${contact.id}|phone|discarded`) % 100 < 35) results.discarded++;
			} else if (status === 'mobile') results.mobile++;
			else results.landline++;
		}
		return results;
	});

	// A running job still trying the field on people in view — the empty
	// card then reads "finding…" instead of prompting a (redundant) run.
	function pendingCount(field: EnrichField): number {
		return scopeContacts.filter((contact) => fieldPending(contact, field)).length;
	}

	// Every value the waterfall returned for the field across the scope —
	// alternates included — bucketed by verification status. The per-person
	// results above only see each person's best value; this is the tooltip's
	// "values" column.
	function valueCountsFor(
		contacts: Contact[],
		field: EnrichField
	): Partial<Record<FieldStatus, number>> {
		const counts: Partial<Record<FieldStatus, number>> = {};
		for (const contact of contacts) {
			if (!fieldAttempted(contact, field)) continue;
			for (const { status } of fieldValues(contact, field)) {
				counts[status] = (counts[status] ?? 0) + 1;
			}
		}
		return counts;
	}

	// The breakdown's "N sources used": the largest waterfall that tried
	// this field on people in view.
	function sourcesFor(contacts: Contact[], field: EnrichField): number {
		const ids = new Set(contacts.flatMap((contact) => contact.enrichmentIds));
		return db.enrichments
			.filter((job) => ids.has(job.id) && job.targets.includes(field))
			.reduce((max, job) => Math.max(max, job.providersChecked), 0);
	}

	function emailBreakdown(
		results: ReturnType<typeof emailResultsFor>,
		values: Partial<Record<FieldStatus, number>>
	): BreakdownRow[] {
		return [
			{
				label: 'Valid',
				color: 'var(--color-green-500)',
				values: values.valid ?? 0,
				people: results.valid
			},
			{
				label: 'Catch-all',
				color: 'var(--color-yellow-500)',
				values: values['catch-all'] ?? 0,
				people: results.catchAll
			},
			{
				label: 'Invalid',
				color: 'var(--color-red-400)',
				values: values.invalid ?? 0,
				people: results.invalid
			},
			{
				label: 'Not found',
				color: 'var(--fe-grey-500)',
				values: results.notFound,
				people: results.notFound
			}
		];
	}

	function nounFor(count: number, plural: string): string {
		return count === 1 ? plural.slice(0, -1) : plural;
	}

	// The card's second line, by priority: values verification dropped, then
	// a quality nuance (landlines, catch-alls), then the all-clear. Filling
	// the slot keeps enriched cards the same height side by side, and turns
	// "nothing to report" into a trust signal.
	function calloutFor(options: {
		discarded: number;
		noun: string;
		nuance: Callout | null;
		found: number;
	}): Callout | null {
		const { discarded, noun, nuance, found } = options;
		if (discarded > 0) {
			return {
				icon: 'shield',
				iconClass: 'text-fe-grey-500',
				text: `${formatCount(discarded)} ${nounFor(discarded, noun)} discarded as not valid`
			};
		}
		if (nuance) return nuance;
		if (found > 0) {
			return {
				icon: 'verified_user',
				iconClass: 'text-green-500',
				text:
					found === 1
						? `The ${nounFor(1, noun)} returned passed verification`
						: `All ${formatCount(found)} ${noun} returned passed verification`
			};
		}
		return null;
	}

	// Second-tier phone results: usable, but not the mobiles the user is after.
	function landlineNuance(landline: number): Callout | null {
		if (landline === 0) return null;
		return {
			icon: 'info',
			iconClass: 'text-fe-grey-500',
			text:
				landline === 1
					? '1 number found is a landline'
					: `${formatCount(landline)} numbers found are landlines`
		};
	}

	// Second-tier email results: the domain accepts everything, so the
	// address couldn't be verified individually.
	function catchAllNuance(catchAll: number): Callout | null {
		if (catchAll === 0) return null;
		return {
			icon: 'info',
			iconClass: 'text-fe-grey-500',
			text:
				catchAll === 1
					? '1 email found is catch-all — delivery not guaranteed'
					: `${formatCount(catchAll)} emails found are catch-all — delivery not guaranteed`
		};
	}

	const metrics = $derived.by(() => {
		const workEmailResults = emailResultsFor(scopeContacts, 'workEmail');
		const personalEmailResults = emailResultsFor(scopeContacts, 'personalEmail');
		const phoneValues = valueCountsFor(scopeContacts, 'mobileNumber');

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
				],
				found: phoneResults.mobile + phoneResults.landline,
				callout: calloutFor({
					discarded: phoneResults.discarded,
					noun: 'phones',
					nuance: landlineNuance(phoneResults.landline),
					found: phoneResults.mobile + phoneResults.landline
				}),
				breakdown: [
					{
						label: 'Valid',
						color: 'var(--color-green-500)',
						values: phoneValues.mobile ?? 0,
						people: phoneResults.mobile
					},
					{
						label: 'Landline',
						color: 'var(--color-yellow-500)',
						values: phoneValues.landline ?? 0,
						people: phoneResults.landline
					},
					{
						label: 'Line not active',
						color: 'var(--color-red-400)',
						values: phoneResults.discarded,
						people: phoneResults.discarded
					},
					{
						label: 'Not found',
						color: 'var(--fe-grey-500)',
						// Discarded people got nothing either — kept apart so the
						// people column still sums to the total asked.
						values: phoneResults.notFound - phoneResults.discarded,
						people: phoneResults.notFound - phoneResults.discarded
					}
				],
				credits: (phoneResults.mobile + phoneResults.landline) * fieldMeta('mobileNumber').credits,
				sources: sourcesFor(scopeContacts, 'mobileNumber'),
				providers: PHONE_PROVIDERS
			},
			{
				key: 'work-email',
				field: 'workEmail',
				label: 'Work emails',
				icon: 'custom-work_email',
				iconBg: 'bg-pink-100',
				total: workEmailResults.total,
				pending: pendingCount('workEmail'),
				segments: emailSegments(workEmailResults),
				// The ratio design tells the discard story: invalid emails are
				// caught by verification and never delivered, so they don't
				// count as found.
				found: workEmailResults.valid + workEmailResults.catchAll,
				callout: calloutFor({
					discarded: workEmailResults.invalid,
					noun: 'emails',
					nuance: catchAllNuance(workEmailResults.catchAll),
					found: workEmailResults.valid + workEmailResults.catchAll
				}),
				breakdown: emailBreakdown(workEmailResults, valueCountsFor(scopeContacts, 'workEmail')),
				credits:
					(workEmailResults.valid + workEmailResults.catchAll) * fieldMeta('workEmail').credits,
				sources: sourcesFor(scopeContacts, 'workEmail'),
				providers: EMAIL_PROVIDERS
			},
			{
				key: 'personal-email',
				field: 'personalEmail',
				label: 'Personal emails',
				icon: 'custom-personal_email',
				iconBg: 'bg-blue-100',
				total: personalEmailResults.total,
				pending: pendingCount('personalEmail'),
				segments: emailSegments(personalEmailResults),
				found: personalEmailResults.valid + personalEmailResults.catchAll,
				callout: calloutFor({
					discarded: personalEmailResults.invalid,
					noun: 'emails',
					nuance: catchAllNuance(personalEmailResults.catchAll),
					found: personalEmailResults.valid + personalEmailResults.catchAll
				}),
				breakdown: emailBreakdown(
					personalEmailResults,
					valueCountsFor(scopeContacts, 'personalEmail')
				),
				credits:
					(personalEmailResults.valid + personalEmailResults.catchAll) *
					fieldMeta('personalEmail').credits,
				sources: sourcesFor(scopeContacts, 'personalEmail'),
				providers: EMAIL_PROVIDERS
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
			`Enrichment started on ${contacts.length} ${contacts.length === 1 ? 'contact' : 'contacts'}`,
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

<!-- "Found / asked ratio" design: the enrichment-rate badge and the fraction.
     Asked includes people a running job is still processing, so the ratio
     fills up as results land. -->
{#snippet ratioNumbers(metric: Metric)}
	{@const asked = metric.total + metric.pending}
	{@const rate = asked === 0 ? 0 : Math.round((metric.found / asked) * 100)}
	<!-- 2πr of the donut arc below, for the dash trick that draws the rate. -->
	{@const circumference = 2 * Math.PI * 6}
	<span class="flex shrink-0 items-baseline gap-2">
		<Badge
			variant="muted"
			size="sm"
			class="self-center pr-2 pl-1 font-medium tabular-nums"
			title="Enrichment rate"
		>
			<!-- Mini donut filled to the rate; the track is the same color dimmed. -->
			<svg viewBox="0 0 16 16" class="-rotate-90">
				<circle
					cx="8"
					cy="8"
					r="6"
					fill="none"
					stroke="currentColor"
					stroke-width="3.5"
					class="opacity-25"
				/>
				<circle
					cx="8"
					cy="8"
					r="6"
					fill="none"
					stroke={rate < 25
						? 'var(--color-red-500)'
						: rate < 50
							? 'var(--color-yellow-500)'
							: 'var(--color-green-500)'}
					stroke-width="3.5"
					stroke-linecap="round"
					stroke-dasharray={circumference}
					stroke-dashoffset={circumference * (1 - rate / 100)}
				/>
			</svg>
			{rate}%
		</Badge>
		<span class="text-lg font-medium text-fe-grey-950 tabular-nums">
			{formatCount(metric.found)}
			<span class="text-fe-grey-500 tabular-nums">/ {formatCount(asked)}</span>
		</span>
	</span>
{/snippet}

<!-- Hover breakdown (dark card, per the Figma tooltip): field header, a
     status table — Total counts every value the waterfall returned,
     alternates included; Per person counts each person once, by their
     best result — and the data sources behind the run. -->
{#snippet breakdownContent(metric: Metric)}
	<!-- Single wrapper carrying the section dividers: Tooltip.Content renders
	     its arrow as a last child, so divide-y on the content itself would
	     catch it and draw a stray band at the bottom. -->
	<div class="flex w-full flex-col divide-y divide-fe-grey-800">
		<div class="flex items-center justify-between gap-3 p-3.5">
			<!-- Same icon chip as the cards' title (size-4 / rounded-[4px] / 11px icon). -->
			<div class="flex min-w-0 items-center gap-1.5">
				<span
					class="flex size-4 shrink-0 items-center justify-center rounded-[4px] {metric.iconBg}"
				>
					<Icon name={metric.icon} class="text-[11px]" />
				</span>
				<!-- Same title treatment as the card, on the dark surface. -->
				<span class="truncate text-[11px] font-medium tracking-wider text-fe-grey-400 uppercase">
					{metric.label}
				</span>
			</div>
			{#if metric.credits > 0}
				<span
					class="flex h-6.5 shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 text-xs"
				>
					<Icon name="custom-credits" class="text-[13px]" />
					<span class="font-medium text-fe-grey-200">{formatCount(metric.credits)}</span>
					<span class="text-fe-grey-400">{metric.credits === 1 ? 'credit' : 'credits'} used</span>
				</span>
			{/if}
		</div>
		<div class="flex flex-col divide-y divide-fe-grey-800">
			<div class="flex divide-x divide-fe-grey-800">
				<span
					class="flex h-9 flex-1 items-center bg-white/5 px-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-fe-grey-500 uppercase"
				>
					Status
				</span>
				<span
					class="flex h-9 w-20 items-center justify-end px-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-fe-grey-500 uppercase"
				>
					Total
				</span>
				<span
					class="flex h-9 w-28 items-center justify-end px-3.5 text-[11px] font-medium tracking-wider whitespace-nowrap text-fe-grey-500 uppercase"
				>
					Per person
				</span>
			</div>
			{#each metric.breakdown as row (row.label)}
				<div class="flex divide-x divide-fe-grey-800">
					<span
						class="flex h-9 flex-1 items-center gap-2 bg-white/5 px-3.5 text-[13px] font-medium text-fe-grey-400"
					>
						<span class="size-1.5 shrink-0 rounded-full" style:background-color={row.color}></span>
						{row.label}
					</span>
					<span
						class="flex h-9 w-20 items-center justify-end px-3.5 text-[13px] font-medium text-fe-grey-200 tabular-nums"
					>
						{formatCount(row.values)}
					</span>
					<span
						class="flex h-9 w-28 items-center justify-end px-3.5 text-[13px] font-medium text-fe-grey-200 tabular-nums"
					>
						{formatCount(row.people)}
					</span>
				</div>
			{/each}
		</div>
		{#if metric.sources > 0}
			<div class="flex flex-col gap-2 p-3.5">
				<p class="text-[13px] text-fe-grey-300">{metric.sources} data sources used</p>
				<div class="flex flex-wrap items-center gap-1">
					{#each metric.providers as name (name)}
						<span
							class="flex h-6.5 items-center rounded-full bg-white/10 px-2.5 text-xs font-medium text-fe-grey-200"
						>
							{name}
						</span>
					{/each}
					{#if metric.sources > metric.providers.length}
						<span
							class="flex h-6.5 items-center rounded-full bg-white/10 px-2.5 text-xs text-fe-grey-400"
						>
							+{metric.sources - metric.providers.length} more
						</span>
					{/if}
				</div>
			</div>
		{/if}
	</div>
{/snippet}

<!-- The card's second line — discarded values, a quality nuance, or the
     all-clear, whichever ranks highest (see calloutFor). -->
{#snippet metricCallout(metric: Metric)}
	{#if metric.callout}
		<p
			class="flex items-center gap-1.5 rounded-lg border border-fe-grey-100 bg-fe-grey-50 px-2 py-2 text-xs text-fe-grey-700"
		>
			<Icon name={metric.callout.icon} class="shrink-0 text-[13px] {metric.callout.iconClass}" />
			{metric.callout.text}
		</p>
	{/if}
{/snippet}

{#if layout === 'header'}
	<!-- Floating cards sharing the leads header's container (the header
	     renders without its divider; this strip draws it instead). All three
	     fields keep a card — un-enriched ones prompt to enrich. -->
	<div class="shrink-0 border-b border-border">
		<div class="grid grid-cols-3 gap-3 px-3 pb-3">
			{#each visibleMetrics as metric (metric.key)}
				{#if metric.total > 0}
					{#if prototypeSettings.enrichmentStatDesign === 'ratio'}
						<Tooltip.Provider delayDuration={300}>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<div
											{...props}
											class="flex min-w-0 flex-col justify-between gap-2.5 rounded-lg border border-border bg-white px-3 py-2 shadow-xs"
										>
											<div class="flex items-center justify-between gap-3">
												{@render metricTitle(metric)}
												{@render ratioNumbers(metric)}
											</div>
											{@render metricCallout(metric)}
										</div>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content
									side="bottom"
									align="start"
									sideOffset={8}
									class="w-80 overflow-hidden rounded-xl border border-fe-grey-800 bg-fe-grey-900 p-0 shadow-md"
								>
									{@render breakdownContent(metric)}
								</Tooltip.Content>
							</Tooltip.Root>
						</Tooltip.Provider>
					{:else}
						<!-- justify-between pins the donut to the bottom, so donuts line
						     up across cards whose legends have fewer rows. -->
						<div
							class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-xs"
						>
							{@render metricTitle(metric)}
							<StatDonut total={metric.total} segments={metric.segments} />
						</div>
					{/if}
				{:else if metric.pending > 0}
					<!-- No results yet, but a running job is on it — no prompt to
					     start a (redundant) run while it's in progress. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-border bg-white px-4 py-3 shadow-xs"
					>
						{@render metricTitle(metric)}
						<p class="text-xs text-fe-grey-600">
							Finding {metric.label.toLowerCase()} for {metric.pending}
							{metric.pending === 1 ? 'contact' : 'contacts'} in this view — results will land here as they
							come in.
						</p>
					</div>
				{:else}
					{@const meta = fieldMeta(metric.field)}
					<!-- Not enriched yet: the card stays, prompting the run. -->
					<div
						class="flex min-w-0 flex-col justify-between gap-3 rounded-lg border border-dashed border-border bg-white px-4 py-3"
					>
						{@render metricTitle(metric)}
						<Button
							variant="outline"
							size="xs"
							class="self-start"
							disabled={scopeContacts.length === 0}
							onclick={() => startFieldEnrichment(metric)}
						>
							{meta.cta}s
							<span class="font-normal text-fe-grey-600 tabular-nums">
								· {formatCount(meta.credits * scopeContacts.length)}
								{meta.credits * scopeContacts.length === 1 ? 'credit' : 'credits'}
							</span>
						</Button>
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
					{#if prototypeSettings.enrichmentStatDesign === 'ratio'}
						<Tooltip.Provider delayDuration={300}>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<div {...props} class="flex flex-col items-start gap-2">
											{@render ratioNumbers(metric)}
											{@render metricCallout(metric)}
										</div>
									{/snippet}
								</Tooltip.Trigger>
								<!-- The sidebar sits at the right edge — open leftward like
								     the job-list tooltips so nothing clips. -->
								<Tooltip.Content
									side="left"
									sideOffset={8}
									class="w-80 overflow-hidden rounded-xl border border-fe-grey-800 bg-fe-grey-900 p-0 shadow-md"
								>
									{@render breakdownContent(metric)}
								</Tooltip.Content>
							</Tooltip.Root>
						</Tooltip.Provider>
					{:else}
						<StatDonut total={metric.total} segments={metric.segments} />
					{/if}
				</div>
			</div>
		</section>
	{/each}
{/if}

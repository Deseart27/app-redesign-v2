<script lang="ts">
	import { page } from '$app/state';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import {
		emailStatus,
		fieldAttempted,
		formatCount,
		phoneStatus,
		type Contact
	} from '$lib/data/contacts.svelte';
	import StatDonut from '../leads/(components)/stat-donut.svelte';
	import { getSurface } from '../leads/(components)/surface';
	import { enrichmentUi } from './enrichments-state.svelte';

	const surface = getSurface();

	interface Segment {
		label: string;
		count: number;
		color: string;
	}

	interface MetricBar {
		key: string;
		label: string;
		icon: string;
		iconBg: string;
		total: number;
		/** Count treated as a "hit" for the rate label (valid/mobile). */
		found: number;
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

	const bars = $derived.by(() => {
		const result: MetricBar[] = [];

		if (phoneResults.total > 0) {
			result.push({
				key: 'phone',
				label: 'Mobile numbers',
				icon: 'custom-phone',
				iconBg: 'bg-brand-100',
				total: phoneResults.total,
				found: phoneResults.mobile,
				segments: [
					{ label: 'Mobile', count: phoneResults.mobile, color: 'var(--color-green-500)' },
					{ label: 'Landline', count: phoneResults.landline, color: 'var(--color-yellow-500)' },
					{ label: 'Not found', count: phoneResults.notFound, color: 'var(--grey-300)' }
				]
			});
		}

		if (workEmailResults.total > 0) {
			result.push({
				key: 'work-email',
				label: 'Work emails',
				icon: 'custom-work_email',
				iconBg: 'bg-pink-100',
				total: workEmailResults.total,
				found: workEmailResults.valid,
				segments: [
					{ label: 'Valid', count: workEmailResults.valid, color: 'var(--color-green-500)' },
					{
						label: 'Catch-all',
						count: workEmailResults.catchAll,
						color: 'var(--color-yellow-500)'
					},
					{ label: 'Invalid', count: workEmailResults.invalid, color: 'var(--color-red-400)' },
					{ label: 'Not found', count: workEmailResults.notFound, color: 'var(--grey-300)' }
				]
			});
		}

		if (personalEmailResults.total > 0) {
			result.push({
				key: 'personal-email',
				label: 'Personal emails',
				icon: 'custom-personal_email',
				iconBg: 'bg-blue-100',
				total: personalEmailResults.total,
				found: personalEmailResults.valid,
				segments: [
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
				]
			});
		}

		return result;
	});

	const hasResults = $derived(
		phoneResults.total > 0 || workEmailResults.total > 0 || personalEmailResults.total > 0
	);

	function rateLabel(found: number, total: number): string {
		if (total === 0) return '0%';
		return `${Math.round((found / total) * 100)}%`;
	}
</script>

{#if hasResults}
	{#if enrichmentUi.metricsView === 'donut'}
		{#if phoneResults.total > 0}
			<section class="flex shrink-0 flex-col gap-6 border-b border-border px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-brand-100"
						>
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
			<section class="flex shrink-0 flex-col gap-6 border-b border-border px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-pink-100"
						>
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
			<section class="flex shrink-0 flex-col gap-6 border-b border-border px-2 py-4">
				<div class="flex flex-col gap-2">
					<h3
						class="flex items-center gap-1.5 px-2.5 pb-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						<span
							class="flex size-4 shrink-0 items-center justify-center rounded-[4px] bg-blue-100"
						>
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
	{:else}
		{#each bars as bar (bar.key)}
			<section class="flex shrink-0 flex-col gap-2 border-b border-border px-2 py-4">
				<div class="flex items-center gap-1.5 px-2.5">
					<span class="flex size-4 shrink-0 items-center justify-center rounded-[4px] {bar.iconBg}">
						<Icon name={bar.icon} class="text-[11px]" />
					</span>
					<span
						class="min-w-0 flex-1 truncate text-[11px] font-medium tracking-wider text-muted-foreground uppercase"
					>
						{bar.label}
					</span>

					<span class="text-xs text-muted-foreground tabular-nums">
						{formatCount(bar.found)} / {formatCount(bar.total)}
					</span>
					<div class="mx-0.5 h-3 w-px bg-grey-400"></div>
					<span class="text-xs font-normal text-foreground tabular-nums">
						{rateLabel(bar.found, bar.total)}
					</span>
				</div>

				<!-- Stacked bar: each segment is a share of the people enriched for this field. -->
				<div class="flex flex-col gap-2 px-2.5">
					<div
						class="flex h-1 w-full overflow-hidden rounded-full bg-grey-100"
						role="img"
						aria-label="{bar.label}: {bar.segments
							.map((segment) => `${segment.label} ${formatCount(segment.count)}`)
							.join(', ')}"
					>
						{#each bar.segments.filter((segment) => segment.count > 0) as segment (segment.label)}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<button
											type="button"
											{...props}
											class="h-full min-w-0 border-0 p-0 transition-opacity hover:opacity-80"
											style:width="{(segment.count / bar.total) * 100}%"
											style:background-color={segment.color}
											aria-label="{segment.label}: {formatCount(segment.count)}"
										></button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content side="top" class="flex items-center gap-1.5">
									<span
										class="size-1.5 shrink-0 rounded-full"
										style:background-color={segment.color}
									></span>
									<span>{segment.label}</span>
									<span class="font-medium tabular-nums">{formatCount(segment.count)}</span>
								</Tooltip.Content>
							</Tooltip.Root>
						{/each}
					</div>

					<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
						{#each bar.segments as segment (segment.label)}
							<div class="flex items-center gap-1.5 text-xs">
								<span class="size-1.5 shrink-0 rounded-full" style:background-color={segment.color}
								></span>
								<span class="text-grey-600">{segment.label}</span>
								<span class="font-medium text-foreground tabular-nums">
									{formatCount(segment.count)}
								</span>
							</div>
						{/each}
					</div>
				</div>
			</section>
		{/each}
	{/if}
{/if}

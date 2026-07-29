<script lang="ts">
	import { PieChart, Text } from 'layerchart';
	import * as Chart from '$lib/components/ui/chart';
	import { formatCount } from '$lib/data/contacts.svelte';

	interface Segment {
		label: string;
		count: number;
		/** CSS color (e.g. 'var(--color-green-500)'), drives both the arc and the legend dot. */
		color: string;
	}

	let { total, segments }: { total: number; segments: Segment[] } = $props();

	// Zero-count segments stay in the legend but are excluded from the pie so
	// they don't produce empty arcs or tooltip entries.
	const chartData = $derived(segments.filter((segment) => segment.count > 0));

	const chartConfig = $derived(
		Object.fromEntries(
			segments.map((segment) => [segment.label, { label: segment.label, color: segment.color }])
		) satisfies Chart.ChartConfig
	);
</script>

<div class="flex items-center gap-3">
	<Chart.Container config={chartConfig} class="aspect-square size-14 shrink-0">
		<PieChart
			data={chartData}
			key="label"
			value="count"
			c="color"
			innerRadius={-6}
			props={{ pie: { motion: 'tween' } }}
		>
			{#snippet aboveMarks()}
				<Text
					value={formatCount(total)}
					textAnchor="middle"
					verticalAnchor="middle"
					class="fill-foreground text-sm! font-medium tabular-nums"
					dy={1}
				/>
			{/snippet}
			{#snippet tooltip()}
				<!-- x pinned to the chart's left edge so the tooltip always opens rightward
				     into the sidebar; the default pointer-flip pushes it outside the sidebar's
				     scroll container, which clips it (LayerChart tooltips can't portal out). -->
				<Chart.Tooltip hideLabel x={0} contained={false} class="min-w-0" />
			{/snippet}
		</PieChart>
	</Chart.Container>

	<div class="flex min-w-0 flex-1 flex-col gap-1">
		{#each segments as segment (segment.label)}
			<div class="flex items-center gap-1.5 text-xs">
				<span class="size-1.5 shrink-0 rounded-full" style:background-color={segment.color}></span>
				<span class="min-w-0 flex-1 truncate text-grey-600">{segment.label}</span>
				<span class="font-medium text-foreground tabular-nums">{formatCount(segment.count)}</span>
			</div>
		{/each}
	</div>
</div>

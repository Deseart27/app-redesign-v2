<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Chart from '$lib/components/ui/chart/index.js';
	import { BarChart } from 'layerchart';

	const { Story } = defineMeta({
		title: 'UI/Chart',
		tags: ['autodocs']
	});

	const chartData = [
		{ month: 'January', desktop: 186, mobile: 80 },
		{ month: 'February', desktop: 305, mobile: 200 },
		{ month: 'March', desktop: 237, mobile: 120 },
		{ month: 'April', desktop: 73, mobile: 190 },
		{ month: 'May', desktop: 209, mobile: 130 },
		{ month: 'June', desktop: 214, mobile: 140 }
	];

	const chartConfig = {
		desktop: { label: 'Desktop', color: 'var(--chart-1)' },
		mobile: { label: 'Mobile', color: 'var(--chart-2)' }
	} satisfies Chart.ChartConfig;
</script>

<Story name="Bar Chart">
	{#snippet template()}
		<div class="w-137.5">
			<Chart.Container config={chartConfig} class="min-h-50 w-full">
				<BarChart
					data={chartData}
					x="month"
					axis="x"
					series={[{ key: 'desktop', label: 'Desktop', color: chartConfig.desktop.color }]}
					props={{
						bars: { stroke: 'none', radius: 8, rounded: 'all' },
						xAxis: { format: (d: string) => d.slice(0, 3) }
					}}
				>
					{#snippet tooltip()}
						<Chart.Tooltip />
					{/snippet}
				</BarChart>
			</Chart.Container>
		</div>
	{/snippet}
</Story>

<Story name="Bar Chart Multiple">
	{#snippet template()}
		<div class="w-137.5">
			<Chart.Container config={chartConfig} class="min-h-50 w-full">
				<BarChart
					data={chartData}
					x="month"
					axis="x"
					seriesLayout="group"
					series={[
						{ key: 'desktop', label: 'Desktop', color: chartConfig.desktop.color },
						{ key: 'mobile', label: 'Mobile', color: chartConfig.mobile.color }
					]}
					props={{
						bars: { stroke: 'none', radius: 4, rounded: 'all' },
						xAxis: { format: (d: string) => d.slice(0, 3) }
					}}
					legend
				>
					{#snippet tooltip()}
						<Chart.Tooltip />
					{/snippet}
				</BarChart>
			</Chart.Container>
		</div>
	{/snippet}
</Story>

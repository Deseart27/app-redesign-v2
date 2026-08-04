<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Slider } from '$lib/components/ui/slider/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Slider',
		component: Slider,
		tags: ['autodocs'],
		argTypes: {
			disabled: { control: 'boolean' },
			min: { control: 'number' },
			max: { control: 'number' },
			step: { control: 'number' }
		},
		args: { disabled: false, min: 0, max: 100, step: 1 }
	});
</script>

<script lang="ts">
	let singleValue = $state(50);
	let rangeValue = $state([25, 75]);
	let steppedValue = $state(40);
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Slider
				type="single"
				bind:value={singleValue}
				min={args.min}
				max={args.max}
				step={args.step}
				disabled={args.disabled}
				aria-label="Volume"
			/>
		</div>
	{/snippet}
</Story>

<Story name="Range">
	{#snippet template(args)}
		<div class="w-96">
			<Slider
				type="multiple"
				bind:value={rangeValue}
				min={args.min}
				max={args.max}
				step={args.step}
				disabled={args.disabled}
				aria-label="Price range"
			/>
		</div>
	{/snippet}
</Story>

<Story name="Stepped" args={{ step: 10 }}>
	{#snippet template(args)}
		<div class="w-96">
			<Slider
				type="single"
				bind:value={steppedValue}
				min={args.min}
				max={args.max}
				step={args.step}
				disabled={args.disabled}
				aria-label="Brightness"
			/>
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<div class="w-96">
			<Slider
				type="single"
				value={30}
				min={args.min}
				max={args.max}
				step={args.step}
				disabled={args.disabled}
				aria-label="Disabled slider"
			/>
		</div>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Progress } from '$lib/components/ui/progress/index.js';

	const { Story } = defineMeta({
		title: 'UI/Progress',
		component: Progress,
		tags: ['autodocs'],
		argTypes: {
			value: { control: { type: 'range', min: 0, max: 100 } },
			max: { control: 'number' }
		},
		args: { value: 33, max: 100 }
	});
</script>

<script lang="ts">
	let animatedValue = $state(13);

	function animate() {
		const timeout = setTimeout(() => {
			animatedValue = 66;
		}, 500);
		return () => clearTimeout(timeout);
	}
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Progress {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Low" args={{ value: 13 }}>
	{#snippet template(args)}
		<div class="w-96">
			<Progress {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Two Thirds" args={{ value: 66 }}>
	{#snippet template(args)}
		<div class="w-96">
			<Progress {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Complete" args={{ value: 100 }}>
	{#snippet template(args)}
		<div class="w-96">
			<Progress {...args} />
		</div>
	{/snippet}
</Story>

<Story name="Animated">
	{#snippet template()}
		<div class="w-96" {@attach animate}>
			<Progress value={animatedValue} />
		</div>
	{/snippet}
</Story>

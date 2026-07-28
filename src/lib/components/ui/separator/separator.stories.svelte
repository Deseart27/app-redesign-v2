<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Separator } from '$lib/components/ui/separator/index.js';

	const { Story } = defineMeta({
		title: 'UI/Separator',
		component: Separator,
		tags: ['autodocs'],
		argTypes: {
			orientation: {
				control: { type: 'select' },
				options: ['horizontal', 'vertical']
			}
		},
		args: { orientation: 'horizontal' }
	});
</script>

<Story name="Horizontal">
	{#snippet template(args)}
		<div class="w-96">
			<div class="space-y-1">
				<h4 class="text-sm leading-none font-medium">Radix Primitives</h4>
				<p class="text-sm text-muted-foreground">An open-source UI component library.</p>
			</div>
			<Separator {...args} class="my-4" />
			<p class="text-sm text-muted-foreground">Content below the separator.</p>
		</div>
	{/snippet}
</Story>

<Story name="Vertical" args={{ orientation: 'vertical' }}>
	{#snippet template(args)}
		<div class="flex h-5 items-center space-x-4 text-sm">
			<div>Blog</div>
			<Separator {...args} />
			<div>Docs</div>
			<Separator {...args} />
			<div>Source</div>
		</div>
	{/snippet}
</Story>

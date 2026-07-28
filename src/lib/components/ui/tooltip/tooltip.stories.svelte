<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Tooltip from '$lib/components/ui/tooltip/index.js';
	import { buttonVariants } from '$lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'UI/Tooltip',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Tooltip.Provider>
			<Tooltip.Root>
				<Tooltip.Trigger class={buttonVariants({ variant: 'outline' })}>Hover me</Tooltip.Trigger>
				<Tooltip.Content>
					<p>Add to library</p>
				</Tooltip.Content>
			</Tooltip.Root>
		</Tooltip.Provider>
	{/snippet}
</Story>

<Story name="Sides">
	{#snippet template()}
		<Tooltip.Provider>
			<div class="flex items-center gap-4">
				<Tooltip.Root>
					<Tooltip.Trigger class={buttonVariants({ variant: 'outline' })}>Top</Tooltip.Trigger>
					<Tooltip.Content side="top">Tooltip on top</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger class={buttonVariants({ variant: 'outline' })}>Right</Tooltip.Trigger>
					<Tooltip.Content side="right">Tooltip on right</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger class={buttonVariants({ variant: 'outline' })}>Bottom</Tooltip.Trigger>
					<Tooltip.Content side="bottom">Tooltip on bottom</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger class={buttonVariants({ variant: 'outline' })}>Left</Tooltip.Trigger>
					<Tooltip.Content side="left">Tooltip on left</Tooltip.Content>
				</Tooltip.Root>
			</div>
		</Tooltip.Provider>
	{/snippet}
</Story>

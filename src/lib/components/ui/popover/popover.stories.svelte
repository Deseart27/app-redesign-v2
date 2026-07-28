<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Popover from '$lib/components/ui/popover/index.js';
	import { buttonVariants } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Popover',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Popover.Root>
			<Popover.Trigger class={buttonVariants({ variant: 'outline' })}>Open popover</Popover.Trigger>
			<Popover.Content class="w-80">
				<div class="grid gap-4">
					<div class="space-y-1">
						<h4 class="leading-none font-medium">Dimensions</h4>
						<p class="text-sm text-muted-foreground">Set the dimensions for the layer.</p>
					</div>
					<div class="grid gap-2">
						<div class="grid grid-cols-3 items-center gap-4">
							<Label for="popover-width">Width</Label>
							<Input id="popover-width" value="100%" class="col-span-2 h-8" />
						</div>
						<div class="grid grid-cols-3 items-center gap-4">
							<Label for="popover-max-width">Max. width</Label>
							<Input id="popover-max-width" value="300px" class="col-span-2 h-8" />
						</div>
						<div class="grid grid-cols-3 items-center gap-4">
							<Label for="popover-height">Height</Label>
							<Input id="popover-height" value="25px" class="col-span-2 h-8" />
						</div>
					</div>
				</div>
			</Popover.Content>
		</Popover.Root>
	{/snippet}
</Story>

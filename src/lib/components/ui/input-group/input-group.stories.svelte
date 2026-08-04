<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as InputGroup from '$lib/components/ui/input-group/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/InputGroup',
		component: InputGroup.Root,
		tags: ['autodocs']
	});
</script>

<Story name="With Icon">
	{#snippet template(args)}
		<div class="w-96">
			<InputGroup.Root {...args}>
				<InputGroup.Addon>
					<Icon name="search" />
				</InputGroup.Addon>
				<InputGroup.Input id="input-group-search" type="search" placeholder="Search..." />
			</InputGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="With Text">
	{#snippet template(args)}
		<div class="w-96">
			<InputGroup.Root {...args}>
				<InputGroup.Addon>
					<InputGroup.Text>https://</InputGroup.Text>
				</InputGroup.Addon>
				<InputGroup.Input id="input-group-url" placeholder="example.com" />
				<InputGroup.Addon align="inline-end">
					<InputGroup.Text>.com</InputGroup.Text>
				</InputGroup.Addon>
			</InputGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="With Button">
	{#snippet template(args)}
		<div class="w-96">
			<InputGroup.Root {...args}>
				<InputGroup.Addon>
					<Icon name="mail" />
				</InputGroup.Addon>
				<InputGroup.Input id="input-group-email" type="email" placeholder="name@example.com" />
				<InputGroup.Addon align="inline-end">
					<InputGroup.Button aria-label="Copy email">
						<Icon name="content_copy" />
					</InputGroup.Button>
				</InputGroup.Addon>
			</InputGroup.Root>
		</div>
	{/snippet}
</Story>

<Story name="With Textarea">
	{#snippet template(args)}
		<div class="w-96">
			<InputGroup.Root {...args}>
				<InputGroup.Textarea id="input-group-message" placeholder="Send a message..." />
				<InputGroup.Addon align="block-end">
					<InputGroup.Text>32 characters left</InputGroup.Text>
					<InputGroup.Button class="ml-auto" variant="default">Send</InputGroup.Button>
				</InputGroup.Addon>
			</InputGroup.Root>
		</div>
	{/snippet}
</Story>

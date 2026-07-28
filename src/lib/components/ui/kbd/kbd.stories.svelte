<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Kbd from '$lib/components/ui/kbd/index.js';

	const { Story } = defineMeta({
		title: 'UI/Kbd',
		component: Kbd.Root,
		tags: ['autodocs']
	});
</script>

<Story name="Single Key">
	{#snippet template(args)}
		<Kbd.Root {...args}>⌘</Kbd.Root>
	{/snippet}
</Story>

<Story name="Key Combination">
	{#snippet template()}
		<Kbd.Group>
			<Kbd.Root>⌘</Kbd.Root>
			<Kbd.Root>⇧</Kbd.Root>
			<Kbd.Root>P</Kbd.Root>
		</Kbd.Group>
	{/snippet}
</Story>

<Story name="With Text">
	{#snippet template()}
		<p class="text-sm text-muted-foreground">
			Press
			<Kbd.Group>
				<Kbd.Root>Ctrl</Kbd.Root>
				<span>+</span>
				<Kbd.Root>K</Kbd.Root>
			</Kbd.Group>
			to open the command palette.
		</p>
	{/snippet}
</Story>

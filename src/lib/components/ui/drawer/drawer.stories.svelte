<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Drawer from '$lib/components/ui/drawer/index.js';
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'UI/Drawer',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Drawer.Root>
			<Drawer.Trigger class={buttonVariants({ variant: 'outline' })}>Open drawer</Drawer.Trigger>
			<Drawer.Content>
				<div class="mx-auto w-full max-w-sm">
					<Drawer.Header>
						<Drawer.Title>Move goal</Drawer.Title>
						<Drawer.Description>Set your daily activity goal.</Drawer.Description>
					</Drawer.Header>
					<div class="p-4 text-center text-4xl font-bold">350</div>
					<Drawer.Footer>
						<Button>Submit</Button>
						<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Drawer.Close>
					</Drawer.Footer>
				</div>
			</Drawer.Content>
		</Drawer.Root>
	{/snippet}
</Story>

<Story name="Direction Right">
	{#snippet template()}
		<Drawer.Root direction="right">
			<Drawer.Trigger class={buttonVariants({ variant: 'outline' })}>
				Open right drawer
			</Drawer.Trigger>
			<Drawer.Content>
				<Drawer.Header>
					<Drawer.Title>Notifications</Drawer.Title>
					<Drawer.Description>Manage how you receive notifications.</Drawer.Description>
				</Drawer.Header>
				<Drawer.Footer>
					<Button>Save</Button>
					<Drawer.Close class={buttonVariants({ variant: 'outline' })}>Close</Drawer.Close>
				</Drawer.Footer>
			</Drawer.Content>
		</Drawer.Root>
	{/snippet}
</Story>

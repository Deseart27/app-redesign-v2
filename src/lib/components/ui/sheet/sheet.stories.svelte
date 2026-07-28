<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Sheet from '$lib/components/ui/sheet/index.js';
	import { Button, buttonVariants } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Sheet',
		tags: ['autodocs']
	});
</script>

<Story name="Right">
	{#snippet template()}
		<Sheet.Root>
			<Sheet.Trigger class={buttonVariants({ variant: 'outline' })}>Open right sheet</Sheet.Trigger>
			<Sheet.Content side="right">
				<Sheet.Header>
					<Sheet.Title>Edit profile</Sheet.Title>
					<Sheet.Description>
						Make changes to your profile here. Click save when you're done.
					</Sheet.Description>
				</Sheet.Header>
				<div class="grid gap-4 px-4">
					<div class="grid gap-2">
						<Label for="sheet-name">Name</Label>
						<Input id="sheet-name" value="Ada Lovelace" />
					</div>
					<div class="grid gap-2">
						<Label for="sheet-username">Username</Label>
						<Input id="sheet-username" value="@ada" />
					</div>
				</div>
				<Sheet.Footer>
					<Button type="submit">Save changes</Button>
					<Sheet.Close class={buttonVariants({ variant: 'outline' })}>Cancel</Sheet.Close>
				</Sheet.Footer>
			</Sheet.Content>
		</Sheet.Root>
	{/snippet}
</Story>

<Story name="Left">
	{#snippet template()}
		<Sheet.Root>
			<Sheet.Trigger class={buttonVariants({ variant: 'outline' })}>Open left sheet</Sheet.Trigger>
			<Sheet.Content side="left">
				<Sheet.Header>
					<Sheet.Title>Navigation</Sheet.Title>
					<Sheet.Description>Browse the different sections of the app.</Sheet.Description>
				</Sheet.Header>
			</Sheet.Content>
		</Sheet.Root>
	{/snippet}
</Story>

<Story name="Top">
	{#snippet template()}
		<Sheet.Root>
			<Sheet.Trigger class={buttonVariants({ variant: 'outline' })}>Open top sheet</Sheet.Trigger>
			<Sheet.Content side="top">
				<Sheet.Header>
					<Sheet.Title>Announcement</Sheet.Title>
					<Sheet.Description>A new version is available.</Sheet.Description>
				</Sheet.Header>
			</Sheet.Content>
		</Sheet.Root>
	{/snippet}
</Story>

<Story name="Bottom">
	{#snippet template()}
		<Sheet.Root>
			<Sheet.Trigger class={buttonVariants({ variant: 'outline' })}>
				Open bottom sheet
			</Sheet.Trigger>
			<Sheet.Content side="bottom">
				<Sheet.Header>
					<Sheet.Title>Cookie preferences</Sheet.Title>
					<Sheet.Description>Manage your cookie settings here.</Sheet.Description>
				</Sheet.Header>
			</Sheet.Content>
		</Sheet.Root>
	{/snippet}
</Story>

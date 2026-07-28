<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Tabs from '$lib/components/ui/tabs/index.js';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Tabs',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Tabs.Root value="account" class="w-100">
			<Tabs.List>
				<Tabs.Trigger value="account">Account</Tabs.Trigger>
				<Tabs.Trigger value="password">Password</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="account">
				<Card.Root>
					<Card.Header>
						<Card.Title>Account</Card.Title>
						<Card.Description>
							Make changes to your account here. Click save when you're done.
						</Card.Description>
					</Card.Header>
					<Card.Content class="grid gap-4">
						<div class="grid gap-2">
							<Label for="tabs-name">Name</Label>
							<Input id="tabs-name" value="Ada Lovelace" />
						</div>
						<div class="grid gap-2">
							<Label for="tabs-username">Username</Label>
							<Input id="tabs-username" value="@ada" />
						</div>
					</Card.Content>
					<Card.Footer>
						<Button>Save changes</Button>
					</Card.Footer>
				</Card.Root>
			</Tabs.Content>
			<Tabs.Content value="password">
				<Card.Root>
					<Card.Header>
						<Card.Title>Password</Card.Title>
						<Card.Description>
							Change your password here. After saving, you'll be logged out.
						</Card.Description>
					</Card.Header>
					<Card.Content class="grid gap-4">
						<div class="grid gap-2">
							<Label for="tabs-current">Current password</Label>
							<Input id="tabs-current" type="password" />
						</div>
						<div class="grid gap-2">
							<Label for="tabs-new">New password</Label>
							<Input id="tabs-new" type="password" />
						</div>
					</Card.Content>
					<Card.Footer>
						<Button>Save password</Button>
					</Card.Footer>
				</Card.Root>
			</Tabs.Content>
		</Tabs.Root>
	{/snippet}
</Story>

<Story name="Line Variant">
	{#snippet template()}
		<Tabs.Root value="overview" class="w-100">
			<Tabs.List variant="line">
				<Tabs.Trigger value="overview">Overview</Tabs.Trigger>
				<Tabs.Trigger value="analytics">Analytics</Tabs.Trigger>
				<Tabs.Trigger value="reports">Reports</Tabs.Trigger>
			</Tabs.List>
			<Tabs.Content value="overview">
				<p class="p-4 text-sm text-muted-foreground">A quick summary of your workspace.</p>
			</Tabs.Content>
			<Tabs.Content value="analytics">
				<p class="p-4 text-sm text-muted-foreground">Traffic and usage metrics.</p>
			</Tabs.Content>
			<Tabs.Content value="reports">
				<p class="p-4 text-sm text-muted-foreground">Monthly generated reports.</p>
			</Tabs.Content>
		</Tabs.Root>
	{/snippet}
</Story>

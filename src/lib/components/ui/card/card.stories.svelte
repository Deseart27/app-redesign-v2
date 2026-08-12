<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Card from '$lib/components/ui/card/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Card',
		tags: ['autodocs']
	});
</script>

<Story name="Login">
	{#snippet template()}
		<Card.Root class="w-full max-w-sm">
			<Card.Header>
				<Card.Title>Login to your account</Card.Title>
				<Card.Description>Enter your email below to login to your account</Card.Description>
				<Card.Action>
					<Button variant="link">Sign Up</Button>
				</Card.Action>
			</Card.Header>
			<Card.Content>
				<div class="flex flex-col gap-6">
					<div class="grid gap-2">
						<Label for="email">Email</Label>
						<Input id="email" type="email" placeholder="m@example.com" required />
					</div>
					<div class="grid gap-2">
						<div class="flex items-center">
							<Label for="password">Password</Label>
							<a
								href="#top"
								class="ml-auto inline-block text-sm underline-offset-4 hover:underline"
							>
								Forgot your password?
							</a>
						</div>
						<Input id="password" type="password" required />
					</div>
				</div>
			</Card.Content>
			<Card.Footer class="flex-col gap-2">
				<Button type="submit" class="w-full">Login</Button>
				<Button variant="outline" class="w-full">Login with Google</Button>
			</Card.Footer>
		</Card.Root>
	{/snippet}
</Story>

<Story name="Link">
	{#snippet template()}
		<Card.Root href="#top" class="w-full max-w-sm">
			<Card.Header>
				<Card.Title>Clickable card</Card.Title>
				<Card.Description>
					This card has an href, so it renders as a link and shows a hover style.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<p class="text-sm text-muted-foreground">Hover me, then click to navigate.</p>
			</Card.Content>
		</Card.Root>
	{/snippet}
</Story>

<Story name="Notification">
	{#snippet template()}
		<Card.Root class="w-full max-w-sm">
			<Card.Header>
				<Card.Title>Notifications</Card.Title>
				<Card.Description>You have 3 unread messages.</Card.Description>
				<Card.Action>
					<Icon name="notifications" class="text-[16px]" />
				</Card.Action>
			</Card.Header>
			<Card.Content>
				<div class="flex flex-col gap-4">
					<div class="grid gap-1">
						<p class="text-sm leading-none font-medium">Your call has been confirmed.</p>
						<p class="text-sm text-muted-foreground">1 hour ago</p>
					</div>
					<div class="grid gap-1">
						<p class="text-sm leading-none font-medium">You have a new message!</p>
						<p class="text-sm text-muted-foreground">1 hour ago</p>
					</div>
					<div class="grid gap-1">
						<p class="text-sm leading-none font-medium">Your subscription is expiring soon.</p>
						<p class="text-sm text-muted-foreground">2 hours ago</p>
					</div>
				</div>
			</Card.Content>
			<Card.Footer>
				<Button class="w-full">Mark all as read</Button>
			</Card.Footer>
		</Card.Root>
	{/snippet}
</Story>

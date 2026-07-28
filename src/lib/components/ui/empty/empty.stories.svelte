<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Empty from '$lib/components/ui/empty/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Empty',
		component: Empty.Root,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Empty.Root {...args}>
				<Empty.Header>
					<Empty.Media variant="icon">
						<Icon name="folder_open" />
					</Empty.Media>
					<Empty.Title>No projects yet</Empty.Title>
					<Empty.Description>
						You haven't created any projects yet. Get started by creating your first project.
					</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button>Create project</Button>
				</Empty.Content>
			</Empty.Root>
		</div>
	{/snippet}
</Story>

<Story name="Without Action">
	{#snippet template(args)}
		<div class="w-96">
			<Empty.Root {...args}>
				<Empty.Header>
					<Empty.Media variant="icon">
						<Icon name="inbox" />
					</Empty.Media>
					<Empty.Title>Inbox empty</Empty.Title>
					<Empty.Description>New notifications will show up here.</Empty.Description>
				</Empty.Header>
			</Empty.Root>
		</div>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as AlertDialog from '$lib/components/ui/alert-dialog/index.js';
	import { buttonVariants } from '$lib/components/ui/button/index.js';

	const { Story } = defineMeta({
		title: 'UI/AlertDialog',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<AlertDialog.Root>
			<AlertDialog.Trigger class={buttonVariants({ variant: 'outline' })}>
				Delete account
			</AlertDialog.Trigger>
			<AlertDialog.Content>
				<AlertDialog.Header>
					<AlertDialog.Title>Are you absolutely sure?</AlertDialog.Title>
					<AlertDialog.Description>
						This action cannot be undone. This will permanently delete your account and remove your
						data from our servers.
					</AlertDialog.Description>
				</AlertDialog.Header>
				<AlertDialog.Footer>
					<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
					<AlertDialog.Action variant="destructive">Delete account</AlertDialog.Action>
				</AlertDialog.Footer>
			</AlertDialog.Content>
		</AlertDialog.Root>
	{/snippet}
</Story>

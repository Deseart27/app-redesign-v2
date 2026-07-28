<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Toaster } from '$lib/components/ui/sonner/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { toast } from 'svelte-sonner';

	const { Story } = defineMeta({
		title: 'UI/Sonner',
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template()}
		<Toaster />
		<Button variant="outline" onclick={() => toast('Event has been created')}>Show toast</Button>
	{/snippet}
</Story>

<Story name="Success">
	{#snippet template()}
		<Toaster />
		<Button variant="outline" onclick={() => toast.success('Profile saved successfully')}>
			Show success toast
		</Button>
	{/snippet}
</Story>

<Story name="Error">
	{#snippet template()}
		<Toaster />
		<Button variant="outline" onclick={() => toast.error('Something went wrong')}>
			Show error toast
		</Button>
	{/snippet}
</Story>

<Story name="With Description And Action">
	{#snippet template()}
		<Toaster />
		<Button
			variant="outline"
			onclick={() =>
				toast('Event has been created', {
					description: 'Sunday, December 03, 2023 at 9:00 AM',
					action: {
						label: 'Undo',
						onClick: () => toast('Undone')
					}
				})}
		>
			Show toast with action
		</Button>
	{/snippet}
</Story>

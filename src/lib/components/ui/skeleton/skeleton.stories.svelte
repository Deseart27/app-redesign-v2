<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Skeleton } from '$lib/components/ui/skeleton/index.js';

	const { Story } = defineMeta({
		title: 'UI/Skeleton',
		component: Skeleton,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Skeleton {...args} class="h-4 w-64" />
	{/snippet}
</Story>

<Story name="Avatar With Text">
	{#snippet template()}
		<div class="flex items-center gap-4">
			<Skeleton class="size-10 rounded-full" />
			<div class="space-y-2">
				<Skeleton class="h-4 w-52" />
				<Skeleton class="h-4 w-40" />
			</div>
		</div>
	{/snippet}
</Story>

<Story name="Card">
	{#snippet template()}
		<div class="flex w-72 flex-col gap-3">
			<Skeleton class="h-40 w-full rounded-xl" />
			<div class="space-y-2">
				<Skeleton class="h-4 w-full" />
				<Skeleton class="h-4 w-3/4" />
			</div>
		</div>
	{/snippet}
</Story>

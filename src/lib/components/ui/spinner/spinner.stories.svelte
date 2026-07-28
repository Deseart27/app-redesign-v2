<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Spinner } from '$lib/components/ui/spinner/index.js';

	const { Story } = defineMeta({
		title: 'UI/Spinner',
		component: Spinner,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Spinner {...args} />
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex items-center gap-4">
			<Spinner class="size-4" />
			<Spinner class="size-6" />
			<Spinner class="size-8" />
		</div>
	{/snippet}
</Story>

<Story name="With Label">
	{#snippet template()}
		<div class="flex items-center gap-2 text-sm text-muted-foreground">
			<Spinner />
			Loading...
		</div>
	{/snippet}
</Story>

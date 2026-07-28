<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Icon',
		component: Icon,
		tags: ['autodocs'],
		argTypes: {
			name: { control: 'text' }
		},
		args: { name: 'arrow_forward' }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Icon {...args} />
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex items-end gap-3">
			<Icon name="favorite" class="text-xs" />
			<Icon name="favorite" class="text-sm" />
			<Icon name="favorite" class="text-base" />
			<Icon name="favorite" class="text-lg" />
			<Icon name="favorite" class="text-xl" />
			<Icon name="favorite" class="text-2xl" />
			<Icon name="favorite" class="text-3xl" />
			<Icon name="favorite" class="text-4xl" />
		</div>
	{/snippet}
</Story>

<Story name="Custom Icons">
	{#snippet template()}
		<div class="flex items-end gap-3">
			<Icon name="custom-credits" class="text-lg" />
			<Icon name="custom-phone" class="text-lg" />
			<Icon name="custom-work_email" class="text-lg" />
			<Icon name="custom-personal_email" class="text-lg" />
		</div>
	{/snippet}
</Story>

<Story name="Inherits Text Size and Color">
	{#snippet template()}
		<p class="flex items-center gap-1 text-lg text-primary">
			Icons default to 1em and currentColor
			<Icon name="check_circle" />
		</p>
	{/snippet}
</Story>

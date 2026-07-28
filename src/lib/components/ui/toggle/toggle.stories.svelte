<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Toggle } from '$lib/components/ui/toggle/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Toggle',
		component: Toggle,
		tags: ['autodocs'],
		argTypes: {
			variant: { control: 'select', options: ['default', 'outline'] },
			size: { control: 'select', options: ['sm', 'default', 'lg'] },
			pressed: { control: 'boolean' },
			disabled: { control: 'boolean' }
		},
		args: { variant: 'default', size: 'default', pressed: false, disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Toggle {...args} aria-label="Toggle bold">
			<Icon name="format_bold" />
		</Toggle>
	{/snippet}
</Story>

<Story name="Outline" args={{ variant: 'outline' }}>
	{#snippet template(args)}
		<Toggle {...args} aria-label="Toggle italic">
			<Icon name="format_italic" />
		</Toggle>
	{/snippet}
</Story>

<Story name="With Text">
	{#snippet template(args)}
		<Toggle {...args} aria-label="Toggle italic">
			<Icon name="format_italic" />
			Italic
		</Toggle>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Toggle {...args} size="sm" aria-label="Toggle bold (small)">
				<Icon name="format_bold" />
			</Toggle>
			<Toggle {...args} size="default" aria-label="Toggle bold (default)">
				<Icon name="format_bold" />
			</Toggle>
			<Toggle {...args} size="lg" aria-label="Toggle bold (large)">
				<Icon name="format_bold" />
			</Toggle>
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<Toggle {...args} aria-label="Toggle underline">
			<Icon name="format_underlined" />
		</Toggle>
	{/snippet}
</Story>

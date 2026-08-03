<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Button',
		component: Button,
		tags: ['autodocs'],
		argTypes: {
			variant: {
				control: { type: 'select' },
				options: ['default', 'primary', 'secondary', 'destructive', 'outline', 'ghost', 'link']
			},
			size: {
				control: { type: 'select' },
				options: ['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg']
			},
			disabled: { control: 'boolean' }
		},
		args: { variant: 'default', size: 'default' }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Button {...args}>Button</Button>
	{/snippet}
</Story>

<Story name="Variants">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-2">
			<Button variant="default">Default</Button>
			<Button variant="primary">Primary</Button>
			<Button variant="secondary">Secondary</Button>
			<Button variant="destructive">Destructive</Button>
			<Button variant="outline">Outline</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="link">Link</Button>
		</div>
	{/snippet}
</Story>

<Story name="Sizes">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-2">
			<Button variant="outline" size="xs">Extra small</Button>
			<Button variant="outline" size="sm">Small</Button>
			<Button variant="outline" size="default">Default</Button>
			<Button variant="outline" size="lg">Large</Button>
		</div>
	{/snippet}
</Story>

<Story name="Icon" args={{ variant: 'outline', size: 'icon' }}>
	{#snippet template(args)}
		<Button {...args} aria-label="Add item">
			<Icon name="add" />
		</Button>
	{/snippet}
</Story>

<Story name="With Leading Icon" args={{ variant: 'outline' }}>
	{#snippet template(args)}
		<Button {...args}>
			<Icon name="mail" data-icon="inline-start" />
			Email
		</Button>
	{/snippet}
</Story>

<Story name="With Trailing Icon" args={{ variant: 'outline' }}>
	{#snippet template(args)}
		<Button {...args}>
			Email
			<Icon name="arrow_forward" data-icon="inline-end" />
		</Button>
	{/snippet}
</Story>

<Story name="Loading" args={{ disabled: true }}>
	{#snippet template(args)}
		<Button {...args}>
			<Spinner data-icon="inline-start" />
			Please wait
		</Button>
	{/snippet}
</Story>

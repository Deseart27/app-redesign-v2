<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Switch } from '$lib/components/ui/switch/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Switch',
		component: Switch,
		tags: ['autodocs'],
		argTypes: {
			checked: { control: 'boolean' },
			disabled: { control: 'boolean' },
			size: { control: 'select', options: ['sm', 'default'] }
		},
		args: { checked: false, disabled: false, size: 'default' }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Switch {...args} aria-label="Airplane mode" />
	{/snippet}
</Story>

<Story name="Checked" args={{ checked: true }}>
	{#snippet template(args)}
		<Switch {...args} aria-label="Airplane mode" />
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<div class="flex flex-col gap-4">
			<Switch {...args} aria-label="Disabled unchecked" />
			<Switch {...args} checked aria-label="Disabled checked" />
		</div>
	{/snippet}
</Story>

<Story name="With Label">
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Switch {...args} id="switch-airplane-mode" />
			<Label for="switch-airplane-mode">Airplane mode</Label>
		</div>
	{/snippet}
</Story>

<Story name="Small" args={{ size: 'sm' }}>
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Switch {...args} id="switch-small" />
			<Label for="switch-small">Notifications</Label>
		</div>
	{/snippet}
</Story>

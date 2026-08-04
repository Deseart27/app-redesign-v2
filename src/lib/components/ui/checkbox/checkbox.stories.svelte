<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Checkbox',
		component: Checkbox,
		tags: ['autodocs'],
		argTypes: {
			checked: { control: 'boolean' },
			indeterminate: { control: 'boolean' },
			disabled: { control: 'boolean' }
		},
		args: { checked: false, indeterminate: false, disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Checkbox {...args} aria-label="Accept terms" />
	{/snippet}
</Story>

<Story name="Checked" args={{ checked: true }}>
	{#snippet template(args)}
		<Checkbox {...args} aria-label="Accept terms" />
	{/snippet}
</Story>

<Story name="With Label">
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Checkbox {...args} id="checkbox-terms" />
			<Label for="checkbox-terms">Accept terms and conditions</Label>
		</div>
	{/snippet}
</Story>

<Story name="Indeterminate" args={{ indeterminate: true }}>
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Checkbox {...args} id="checkbox-indeterminate" />
			<Label for="checkbox-indeterminate">Select all</Label>
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Checkbox {...args} id="checkbox-disabled" />
			<Label for="checkbox-disabled">Disabled option</Label>
		</div>
	{/snippet}
</Story>

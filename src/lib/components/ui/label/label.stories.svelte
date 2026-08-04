<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Label } from '$lib/components/ui/label/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Checkbox } from '$lib/components/ui/checkbox/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Label',
		component: Label,
		tags: ['autodocs']
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Label {...args} for="label-default">Your email address</Label>
	{/snippet}
</Story>

<Story name="With Input">
	{#snippet template(args)}
		<div class="grid w-96 gap-2">
			<Label {...args} for="label-input">Email</Label>
			<Input id="label-input" type="email" placeholder="name@example.com" />
		</div>
	{/snippet}
</Story>

<Story name="With Checkbox">
	{#snippet template(args)}
		<div class="flex items-center gap-2">
			<Checkbox id="label-checkbox" />
			<Label {...args} for="label-checkbox">Accept terms and conditions</Label>
		</div>
	{/snippet}
</Story>

<Story name="With Disabled Input">
	{#snippet template(args)}
		<div class="group grid w-96 gap-2" data-disabled="true">
			<Label {...args} for="label-disabled">Username</Label>
			<Input id="label-disabled" placeholder="Disabled" disabled />
		</div>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as RadioGroup from '$lib/components/ui/radio-group/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/RadioGroup',
		component: RadioGroup.Root,
		tags: ['autodocs'],
		argTypes: {
			disabled: { control: 'boolean' }
		},
		args: { disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<RadioGroup.Root value="comfortable" {...args}>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="default" id="radio-density-default" />
				<Label for="radio-density-default">Default</Label>
			</div>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="comfortable" id="radio-density-comfortable" />
				<Label for="radio-density-comfortable">Comfortable</Label>
			</div>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="compact" id="radio-density-compact" />
				<Label for="radio-density-compact">Compact</Label>
			</div>
		</RadioGroup.Root>
	{/snippet}
</Story>

<Story name="With Disabled Item">
	{#snippet template(args)}
		<RadioGroup.Root value="all" {...args}>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="all" id="radio-notify-all" />
				<Label for="radio-notify-all">All notifications</Label>
			</div>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="mentions" id="radio-notify-mentions" disabled />
				<Label for="radio-notify-mentions">Mentions only (unavailable)</Label>
			</div>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="none" id="radio-notify-none" />
				<Label for="radio-notify-none">Nothing</Label>
			</div>
		</RadioGroup.Root>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<RadioGroup.Root value="yes" {...args}>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="yes" id="radio-disabled-yes" />
				<Label for="radio-disabled-yes">Yes</Label>
			</div>
			<div class="flex items-center gap-2">
				<RadioGroup.Item value="no" id="radio-disabled-no" />
				<Label for="radio-disabled-no">No</Label>
			</div>
		</RadioGroup.Root>
	{/snippet}
</Story>

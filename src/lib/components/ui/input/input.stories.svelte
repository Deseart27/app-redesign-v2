<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Input',
		component: Input,
		tags: ['autodocs'],
		argTypes: {
			type: {
				control: { type: 'select' },
				options: ['text', 'email', 'password', 'number', 'search', 'tel', 'url']
			},
			disabled: { control: 'boolean' },
			placeholder: { control: 'text' }
		},
		args: { type: 'text', placeholder: 'Type here...', disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Input {...args} aria-label="Text input" />
		</div>
	{/snippet}
</Story>

<Story name="With Label" args={{ type: 'email', placeholder: 'name@example.com' }}>
	{#snippet template(args)}
		<div class="grid w-96 gap-2">
			<Label for="input-email">Email</Label>
			<Input {...args} id="input-email" />
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true, placeholder: 'Disabled input' }}>
	{#snippet template(args)}
		<div class="w-96">
			<Input {...args} aria-label="Disabled input" />
		</div>
	{/snippet}
</Story>

<Story name="File" args={{ type: 'file', placeholder: undefined }}>
	{#snippet template(args)}
		<div class="grid w-96 gap-2">
			<Label for="input-file">Picture</Label>
			<Input {...args} id="input-file" />
		</div>
	{/snippet}
</Story>

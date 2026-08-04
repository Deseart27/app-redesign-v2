<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Textarea } from '$lib/components/ui/textarea/index.js';
	import { Label } from '$lib/components/ui/label/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Textarea',
		component: Textarea,
		tags: ['autodocs'],
		argTypes: {
			disabled: { control: 'boolean' },
			placeholder: { control: 'text' }
		},
		args: { placeholder: 'Type your message here.', disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Textarea {...args} aria-label="Message" />
		</div>
	{/snippet}
</Story>

<Story name="With Label">
	{#snippet template(args)}
		<div class="grid w-96 gap-2">
			<Label for="textarea-message">Your message</Label>
			<Textarea {...args} id="textarea-message" />
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<div class="w-96">
			<Textarea {...args} aria-label="Disabled message" />
		</div>
	{/snippet}
</Story>

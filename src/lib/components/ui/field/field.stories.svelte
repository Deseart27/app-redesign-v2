<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Switch } from '$lib/components/ui/switch/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Field',
		component: Field.Field,
		tags: ['autodocs'],
		argTypes: {
			orientation: { control: 'select', options: ['vertical', 'horizontal', 'responsive'] }
		},
		args: { orientation: 'vertical' }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<div class="w-96">
			<Field.Field {...args}>
				<Field.Label for="field-username">Username</Field.Label>
				<Input id="field-username" placeholder="shadcn" />
				<Field.Description>Choose a unique username for your account.</Field.Description>
			</Field.Field>
		</div>
	{/snippet}
</Story>

<Story name="Field Set">
	{#snippet template(args)}
		<div class="w-96">
			<Field.Set>
				<Field.Legend>Profile</Field.Legend>
				<Field.Description>Basic information about your account.</Field.Description>
				<Field.Group>
					<Field.Field {...args}>
						<Field.Label for="fieldset-name">Name</Field.Label>
						<Input id="fieldset-name" placeholder="Evil Rabbit" />
					</Field.Field>
					<Field.Field {...args}>
						<Field.Label for="fieldset-email">Email</Field.Label>
						<Input id="fieldset-email" type="email" placeholder="evil@rabbit.dev" />
						<Field.Description>We will never share your email.</Field.Description>
					</Field.Field>
					<Field.Separator />
					<Field.Field orientation="horizontal">
						<Field.Content>
							<Field.Label for="fieldset-newsletter">Newsletter</Field.Label>
							<Field.Description>Receive product updates by email.</Field.Description>
						</Field.Content>
						<Switch id="fieldset-newsletter" />
					</Field.Field>
				</Field.Group>
			</Field.Set>
		</div>
	{/snippet}
</Story>

<Story name="Horizontal" args={{ orientation: 'horizontal' }}>
	{#snippet template(args)}
		<div class="w-96">
			<Field.Field {...args}>
				<Field.Content>
					<Field.Title>Two-factor authentication</Field.Title>
					<Field.Description>Require a verification code when signing in.</Field.Description>
				</Field.Content>
				<Switch id="field-2fa" />
			</Field.Field>
		</div>
	{/snippet}
</Story>

<Story name="With Error">
	{#snippet template(args)}
		<div class="w-96">
			<Field.Field {...args} data-invalid="true">
				<Field.Label for="field-email-error">Email</Field.Label>
				<Input id="field-email-error" type="email" value="not-an-email" aria-invalid="true" />
				<Field.Error errors={[{ message: 'Please enter a valid email address.' }]} />
			</Field.Field>
		</div>
	{/snippet}
</Story>

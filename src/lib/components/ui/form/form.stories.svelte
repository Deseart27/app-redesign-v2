<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Form from '$lib/components/ui/form/index.js';
	import { Input } from '$lib/components/ui/input/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Form',
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	import { defaults, superForm } from 'sveltekit-superforms';
	import { superformClient } from 'sveltekit-superforms/adapters';

	type ProfileForm = { username: string; email: string };

	const validators = superformClient<ProfileForm>({
		username: (value) =>
			!value || value.length < 2 ? 'Username must be at least 2 characters.' : null,
		email: (value) => (!value || !value.includes('@') ? 'Please enter a valid email.' : null)
	});

	const form = superForm(defaults<ProfileForm>({ username: '', email: '' }, validators), {
		SPA: true,
		validators
	});

	const { form: formData, enhance } = form;
</script>

<Story name="Default">
	{#snippet template()}
		<form method="POST" use:enhance class="w-96 space-y-6">
			<Form.Field {form} name="username">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Username</Form.Label>
						<Input {...props} placeholder="shadcn" bind:value={$formData.username} />
					{/snippet}
				</Form.Control>
				<Form.Description>This is your public display name.</Form.Description>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Field {form} name="email">
				<Form.Control>
					{#snippet children({ props })}
						<Form.Label>Email</Form.Label>
						<Input
							{...props}
							type="email"
							placeholder="you@example.com"
							bind:value={$formData.email}
						/>
					{/snippet}
				</Form.Control>
				<Form.Description>We will use this to contact you.</Form.Description>
				<Form.FieldErrors />
			</Form.Field>
			<Form.Button>Submit</Form.Button>
		</form>
	{/snippet}
</Story>

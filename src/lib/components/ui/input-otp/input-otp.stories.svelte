<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as InputOTP from '$lib/components/ui/input-otp/index.js';
	import { Label } from '$lib/components/ui/label/index.js';
	import { REGEXP_ONLY_DIGITS } from 'bits-ui';

	const { Story } = defineMeta({
		title: 'UI/Form/InputOTP',
		component: InputOTP.Root,
		tags: ['autodocs'],
		argTypes: {
			disabled: { control: 'boolean' }
		},
		args: { disabled: false }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<InputOTP.Root maxlength={6} disabled={args.disabled}>
			{#snippet children({ cells })}
				<InputOTP.Group>
					{#each cells as cell, i (i)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
			{/snippet}
		</InputOTP.Root>
	{/snippet}
</Story>

<Story name="With Separator">
	{#snippet template(args)}
		<InputOTP.Root maxlength={6} pattern={REGEXP_ONLY_DIGITS} disabled={args.disabled}>
			{#snippet children({ cells })}
				<InputOTP.Group>
					{#each cells.slice(0, 3) as cell, i (i)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
				<InputOTP.Separator />
				<InputOTP.Group>
					{#each cells.slice(3, 6) as cell, i (i)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
			{/snippet}
		</InputOTP.Root>
	{/snippet}
</Story>

<Story name="With Label">
	{#snippet template(args)}
		<div class="grid gap-2">
			<Label for="input-otp-code">Verification code</Label>
			<InputOTP.Root
				id="input-otp-code"
				maxlength={6}
				pattern={REGEXP_ONLY_DIGITS}
				disabled={args.disabled}
			>
				{#snippet children({ cells })}
					<InputOTP.Group>
						{#each cells as cell, i (i)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</div>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<InputOTP.Root maxlength={6} disabled={args.disabled}>
			{#snippet children({ cells })}
				<InputOTP.Group>
					{#each cells as cell, i (i)}
						<InputOTP.Slot {cell} />
					{/each}
				</InputOTP.Group>
			{/snippet}
		</InputOTP.Root>
	{/snippet}
</Story>

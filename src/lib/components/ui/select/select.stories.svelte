<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Select from '$lib/components/ui/select/index.js';

	const { Story } = defineMeta({
		title: 'UI/Form/Select',
		component: Select.Root,
		tags: ['autodocs'],
		argTypes: {
			disabled: { control: 'boolean' }
		},
		args: { disabled: false }
	});

	const fruits = [
		{ value: 'apple', label: 'Apple' },
		{ value: 'banana', label: 'Banana' },
		{ value: 'blueberry', label: 'Blueberry' },
		{ value: 'grapes', label: 'Grapes' },
		{ value: 'pineapple', label: 'Pineapple' }
	];

	const vegetables = [
		{ value: 'carrot', label: 'Carrot' },
		{ value: 'potato', label: 'Potato' },
		{ value: 'broccoli', label: 'Broccoli' }
	];
</script>

<script lang="ts">
	let value = $state('');

	const triggerContent = $derived(
		[...fruits, ...vegetables].find((item) => item.value === value)?.label ?? 'Select a fruit'
	);
</script>

<Story name="Default">
	{#snippet template(args)}
		<Select.Root type="single" bind:value disabled={args.disabled}>
			<Select.Trigger class="w-48">
				{triggerContent}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.GroupHeading>Fruits</Select.GroupHeading>
					{#each fruits as fruit (fruit.value)}
						<Select.Item value={fruit.value} label={fruit.label} />
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

<Story name="With Groups">
	{#snippet template(args)}
		<Select.Root type="single" bind:value disabled={args.disabled}>
			<Select.Trigger class="w-48">
				{triggerContent}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.GroupHeading>Fruits</Select.GroupHeading>
					{#each fruits as fruit (fruit.value)}
						<Select.Item value={fruit.value} label={fruit.label} />
					{/each}
				</Select.Group>
				<Select.Separator />
				<Select.Group>
					<Select.GroupHeading>Vegetables</Select.GroupHeading>
					{#each vegetables as vegetable (vegetable.value)}
						<Select.Item value={vegetable.value} label={vegetable.label} />
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

<Story name="With Disabled Item">
	{#snippet template(args)}
		<Select.Root type="single" bind:value disabled={args.disabled}>
			<Select.Trigger class="w-48">
				{triggerContent}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.GroupHeading>Fruits</Select.GroupHeading>
					<Select.Item value="apple" label="Apple" />
					<Select.Item value="banana" label="Banana" disabled />
					<Select.Item value="blueberry" label="Blueberry" />
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

<Story name="Disabled" args={{ disabled: true }}>
	{#snippet template(args)}
		<Select.Root type="single" bind:value disabled={args.disabled}>
			<Select.Trigger class="w-48">
				{triggerContent}
			</Select.Trigger>
			<Select.Content>
				<Select.Group>
					<Select.GroupHeading>Fruits</Select.GroupHeading>
					{#each fruits as fruit (fruit.value)}
						<Select.Item value={fruit.value} label={fruit.label} />
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</Story>

<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import { Spinner } from '$lib/components/ui/spinner/index.js';
	import { Icon } from '$lib/components/ui/icon/index.js';

	const { Story } = defineMeta({
		title: 'UI/Badge',
		component: Badge,
		tags: ['autodocs'],
		argTypes: {
			variant: {
				control: { type: 'select' },
				options: ['default', 'muted', 'purple', 'pink', 'green', 'blue', 'yellow', 'orange', 'red']
			},
			size: {
				control: { type: 'select' },
				options: ['default', 'sm', 'lg']
			}
		},
		args: { variant: 'default' }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Badge {...args}>Badge</Badge>
	{/snippet}
</Story>

<Story name="Variants">
	{#snippet template()}
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant="default">Default</Badge>
			<Badge variant="muted">Muted</Badge>
			<Badge variant="purple">Purple</Badge>
			<Badge variant="green">Green</Badge>
			<Badge variant="blue">Blue</Badge>
			<Badge variant="yellow">Yellow</Badge>
			<Badge variant="orange">Orange</Badge>
			<Badge variant="red">Red</Badge>
		</div>
	{/snippet}
</Story>

<Story name="With Icon" args={{ variant: 'green' }}>
	{#snippet template(args)}
		<Badge {...args}>
			<Icon name="check" data-icon="inline-start" />
			Verified
		</Badge>
	{/snippet}
</Story>

<Story name="With Trailing Icon & href" args={{ variant: 'pink' }}>
	{#snippet template(args)}
		<Badge {...args} href="#">
			Find work email
			<Icon name="arrow_forward" data-icon="inline-end" />
		</Badge>
	{/snippet}
</Story>

<Story name="Loading" args={{ variant: 'purple' }}>
	{#snippet template(args)}
		<Badge {...args}>
			<Spinner data-icon="inline-start" />
			Enriching...
		</Badge>
	{/snippet}
</Story>

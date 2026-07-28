<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import * as Pagination from '$lib/components/ui/pagination/index.js';

	const { Story } = defineMeta({
		title: 'UI/Pagination',
		component: Pagination.Root,
		tags: ['autodocs'],
		argTypes: {
			count: { control: 'number' },
			perPage: { control: 'number' },
			siblingCount: { control: 'number' }
		},
		args: { count: 100, perPage: 10, siblingCount: 1 }
	});
</script>

<Story name="Default">
	{#snippet template(args)}
		<Pagination.Root {...args}>
			{#snippet children({ pages, currentPage })}
				<Pagination.Content>
					<Pagination.Item>
						<Pagination.Previous />
					</Pagination.Item>
					{#each pages as page (page.key)}
						{#if page.type === 'ellipsis'}
							<Pagination.Item>
								<Pagination.Ellipsis />
							</Pagination.Item>
						{:else}
							<Pagination.Item>
								<Pagination.Link {page} isActive={currentPage === page.value} />
							</Pagination.Item>
						{/if}
					{/each}
					<Pagination.Item>
						<Pagination.Next />
					</Pagination.Item>
				</Pagination.Content>
			{/snippet}
		</Pagination.Root>
	{/snippet}
</Story>

<Story name="Few Pages" args={{ count: 30, perPage: 10 }}>
	{#snippet template(args)}
		<Pagination.Root {...args}>
			{#snippet children({ pages, currentPage })}
				<Pagination.Content>
					<Pagination.Item>
						<Pagination.Previous />
					</Pagination.Item>
					{#each pages as page (page.key)}
						{#if page.type === 'ellipsis'}
							<Pagination.Item>
								<Pagination.Ellipsis />
							</Pagination.Item>
						{:else}
							<Pagination.Item>
								<Pagination.Link {page} isActive={currentPage === page.value} />
							</Pagination.Item>
						{/if}
					{/each}
					<Pagination.Item>
						<Pagination.Next />
					</Pagination.Item>
				</Pagination.Content>
			{/snippet}
		</Pagination.Root>
	{/snippet}
</Story>

<Story name="More Siblings" args={{ count: 200, perPage: 10, siblingCount: 2 }}>
	{#snippet template(args)}
		<Pagination.Root {...args} page={10}>
			{#snippet children({ pages, currentPage })}
				<Pagination.Content>
					<Pagination.Item>
						<Pagination.Previous />
					</Pagination.Item>
					{#each pages as page (page.key)}
						{#if page.type === 'ellipsis'}
							<Pagination.Item>
								<Pagination.Ellipsis />
							</Pagination.Item>
						{:else}
							<Pagination.Item>
								<Pagination.Link {page} isActive={currentPage === page.value} />
							</Pagination.Item>
						{/if}
					{/each}
					<Pagination.Item>
						<Pagination.Next />
					</Pagination.Item>
				</Pagination.Content>
			{/snippet}
		</Pagination.Root>
	{/snippet}
</Story>

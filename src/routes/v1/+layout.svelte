<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/assets/logo.svg';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { cn } from '$lib/utils';

	let BASE_PATH = '/v1';

	const NAV_ITEMS = [
		{
			label: 'Search',
			href: `${BASE_PATH}/search`,
			description: 'Find your ideal customers across a 500M+ people and companies database.'
		},
		{
			label: 'Lists',
			href: `${BASE_PATH}/leads`,
			description: "All the people and companies you've saved or enriched."
		},
		{
			label: 'Enrichments',
			href: `${BASE_PATH}/enrichments`,
			description: 'Enrich people with verified mobile numbers, emails and complete B2B profile.'
		},
		{
			label: 'API & Integrations',
			href: `${BASE_PATH}/integrations`,
			description: 'Connect FullEnrich to your'
		}
	];

	let { children } = $props();
</script>

<main class="flex min-h-screen flex-col bg-grey-50 px-3">
	<nav class="inline-flex h-14 items-center justify-between gap-0">
		<div class="flex items-center">
			<a
				href={resolve('/v1/search')}
				class="flex items-center rounded-sm px-2.5"
				aria-label="FullEnrich home"
			>
				<img src={logo} alt="FullEnrich" class="size-7" />
			</a>

			<Tooltip.Provider delayDuration={300}>
				{#each NAV_ITEMS as item (item.href)}
					{@const active = page.url.pathname.startsWith(item.href)}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="ghost"
									class={cn('rounded-full', active && ' ', !active && 'text-muted-foreground/80')}
									href={item.href}
									aria-current={active ? 'page' : undefined}
								>
									{item.label}
								</Button>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content side="bottom" class="max-w-48 p-2.5 text-xs">
							<p>{item.description}</p>
						</Tooltip.Content>
					</Tooltip.Root>
				{/each}
			</Tooltip.Provider>
		</div>
		<div class="inline-flex items-center gap-2">
			<!-- Lands on the enrichments home with the contact-info card preselected. -->
			<Button variant="outline" size="sm" href="{BASE_PATH}/enrichments?kind=contact-info">
				<Icon name="add" class="text-[16px] opacity-60" />
				New enrichment
			</Button>
			<div class="mx-1 h-6 w-px bg-grey-400"></div>
			<Badge
				variant="yellow"
				size="lg"
				class="gap-1.5 border-credits-200 bg-credits-50 pr-2.5 pl-2 text-sm text-credits-900"
			>
				<Icon name="custom-credits" class="text-[16px]" />
				<span class="flex items-center gap-0.5 font-medium">
					<span>50</span>
					<span class="opacity-75">credits</span>
				</span>
			</Badge>
			<Button variant="ghost">
				Acme Inc.
				<Icon name="expand_more" />
			</Button>
		</div>
	</nav>

	{@render children()}
</main>

<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/assets/logo.svg';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import { cn } from '$lib/utils';

	let BASE_PATH = '/v1';

	const NAV_ITEMS = [
		{ label: 'Search', href: `${BASE_PATH}/search` },
		{ label: 'Leads', href: `${BASE_PATH}/leads` },
		{ label: 'Enrichments', href: `${BASE_PATH}/enrichments` },
		{ label: 'API & Integrations', href: `${BASE_PATH}/integrations` }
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

			{#each NAV_ITEMS as item (item.href)}
				{@const active = page.url.pathname.startsWith(item.href)}
				<Button
					variant="ghost"
					class={cn('rounded-full', active && ' ', !active && 'text-muted-foreground/80')}
					href={item.href}
					aria-current={active ? 'page' : undefined}
				>
					{item.label}
				</Button>
			{/each}
		</div>
		<div class="inline-flex items-center gap-2">
			<Button variant="outline" size="sm" href="{BASE_PATH}/enrichments/new">
				<Icon name="add" class="text-[16px] opacity-60" />
				New enrichment
			</Button>
			<div class="mx-1 h-6 w-px bg-grey-400"></div>
			<Badge
				variant="yellow"
				size="lg"
				class="gap-1.5 border-warning-100 bg-warning-50 pr-2.5 pl-2 text-sm text-warning-800"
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

<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/assets/logo.svg';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Button from '$lib/components/ui/button/button.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import { cn } from '$lib/utils';
	import { crmSync, crmSyncMeta } from './crm-sync.svelte';
	import { INTEGRATION_NAV_ITEMS, NAV_ITEMS, type NavItem } from './nav';
	import { newEnrichmentEntryHref } from './new-enrichment-dialog.svelte';
	import { prototypeSettings } from './prototype-settings.svelte';
	import RunningEnrichments from './running-enrichments.svelte';
</script>

{#snippet navTab(item: NavItem, integration: boolean = false)}
	{@const active = page.url.pathname.startsWith(item.href)}
	{@const sync = integration ? crmSyncMeta(crmSync.status) : null}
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
					{#if sync}
						<!-- Logo chip like enrichment source chips, plus a sync status dot. -->
						<span
							class={cn(
								'relative flex size-5 shrink-0 items-center justify-center rounded-[4px]',
								item.chip
							)}
						>
							<Icon name={item.icon} class="text-[13px]" />
							<span
								class={cn(
									'absolute -right-px -bottom-px size-1.5 rounded-full ring-2 ring-white',
									sync.dot
								)}
								role="status"
								aria-label={sync.label}
							></span>
						</span>
					{/if}
					{item.label}
				</Button>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content side="bottom" class="flex max-w-48 flex-col items-stretch gap-0 p-2.5 text-xs">
			<p>{item.description}</p>
			{#if sync}
				<!-- Connection state footer: status, details, date. -->
				<div class="mt-2 flex flex-col gap-1 border-t border-background/20 pt-2">
					<span class="flex items-center gap-1.5 font-medium">
						<span class={cn('size-1.5 rounded-full', sync.dot)}></span>
						{sync.label}
					</span>
					<p class="opacity-70">{sync.detail}</p>
					<p class="opacity-50">{sync.timestamp}</p>
				</div>
			{/if}
		</Tooltip.Content>
	</Tooltip.Root>
{/snippet}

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
				{@render navTab(item)}
			{/each}

			<!-- Connected integrations get their own tabs after a divider, logo
			     first — hidden (divider included) unless the prototype's CRM
			     tab setting turns them on. -->
			{#if prototypeSettings.crmTab === 'shown'}
				<div class="mx-2 h-5 w-px shrink-0 bg-fe-grey-400"></div>
				{#each INTEGRATION_NAV_ITEMS as item (item.href)}
					{@render navTab(item, true)}
				{/each}
			{/if}
		</Tooltip.Provider>
	</div>
	<div class="inline-flex items-center gap-2">
		<!-- Live indicator for in-progress enrichments — hidden while idle. -->
		<RunningEnrichments />
		<!-- Opens the wizard dialog in place, or the Enrichments home in the
		     inline flow — per the prototype's enrichment-flow setting. -->
		<Button variant="outline" size="sm" href={newEnrichmentEntryHref()}>
			<Icon name="add" class="text-[16px] opacity-60" />
			New enrichment
		</Button>
		<div class="mx-1 h-6 w-px bg-fe-grey-400"></div>
		<Badge
			variant="yellow"
			size="lg"
			class="gap-1.5 border-fe-credits-200 bg-fe-credits-50 pr-2.5 pl-2 text-sm text-fe-credits-900"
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

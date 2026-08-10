<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/assets/logo.svg';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { cn } from '$lib/utils';
	import { crmSync, crmSyncMeta } from './crm-sync.svelte';
	import { INTEGRATION_NAV_ITEMS, NAV_ITEMS } from './nav';
	import { newEnrichmentEntryHref } from './new-enrichment-dialog.svelte';
	import { prototypeSettings } from './prototype-settings.svelte';
</script>

<Sidebar.Root collapsible="icon" class="border-none! **:data-[slot=sidebar-inner]:bg-transparent">
	<Sidebar.Header>
		<div class="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton size="lg">
						{#snippet child({ props })}
							<a href={resolve('/v1/search')} {...props} aria-label="FullEnrich home">
								<img src={logo} alt="FullEnrich" class="size-8 shrink-0" />
								<div class="grid flex-1 text-left leading-tight">
									<span class="truncate font-semibold">FullEnrich</span>
									<span class="truncate text-xs text-muted-foreground">Acme Inc.</span>
								</div>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
			<Sidebar.Trigger class="shrink-0" />
		</div>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<!-- Opens the wizard dialog in place, or the Enrichments home in
				     the inline flow — per the prototype's enrichment-flow setting. -->
				<Sidebar.MenuButton variant="outline" tooltipContent="New enrichment">
					{#snippet child({ props })}
						<a href={newEnrichmentEntryHref()} {...props}>
							<Icon name="add" class="text-[16px] opacity-60" />
							<span>New enrichment</span>
						</a>
					{/snippet}
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Header>

	<Sidebar.Content>
		<Sidebar.Group>
			<!-- <Sidebar.GroupLabel>Platform</Sidebar.GroupLabel> -->
			<Sidebar.GroupContent>
				<Sidebar.Menu>
					{#each NAV_ITEMS as item (item.href)}
						{@const active = page.url.pathname.startsWith(item.href)}
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={active} tooltipContent={item.label}>
								{#snippet child({ props })}
									<a
										href={resolve(item.href)}
										aria-current={active ? 'page' : undefined}
										{...props}
									>
										<Icon name={item.icon} class={['text-[16px] opacity-30']} />
										<span>{item.label}</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					{/each}

					<!-- Connected integrations get their own tabs after a separator,
					     logo first — hidden (separator included) unless the
					     prototype's CRM tab setting turns them on. -->
					{#if prototypeSettings.crmTab === 'shown'}
						<Sidebar.Separator class="my-1" />
						{#each INTEGRATION_NAV_ITEMS as item (item.href)}
							{@const active = page.url.pathname.startsWith(item.href)}
							{@const sync = crmSyncMeta(crmSync.status)}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={active} tooltipContent={item.label}>
									{#snippet child({ props })}
										<a
											href={resolve(item.href)}
											aria-current={active ? 'page' : undefined}
											{...props}
										>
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
														'absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-white',
														sync.dot
													)}
													role="status"
													aria-label={sync.label}
												></span>
											</span>
											<span>{item.label}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
						{/each}
					{/if}
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Badge
			variant="yellow"
			size="lg"
			class="justify-center gap-1.5 border-fe-credits-200 bg-fe-credits-50 py-1.5 text-sm text-fe-credits-900 group-data-[collapsible=icon]:hidden"
		>
			<Icon name="custom-credits" class="text-[16px]" />
			<span class="flex items-center gap-0.5 font-medium">
				<span>50</span>
				<span class="opacity-75">credits</span>
			</span>
		</Badge>
		<Sidebar.Menu>
			<Sidebar.MenuItem>
				<Sidebar.MenuButton tooltipContent="Acme Inc.">
					<Icon name="domain" class="text-[16px] opacity-60" />
					<span>Acme Inc.</span>
					<Icon name="expand_more" class="ml-auto text-[16px] opacity-60" />
				</Sidebar.MenuButton>
			</Sidebar.MenuItem>
		</Sidebar.Menu>
	</Sidebar.Footer>

	<Sidebar.Rail />
</Sidebar.Root>

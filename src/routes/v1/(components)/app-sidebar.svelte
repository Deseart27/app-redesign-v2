<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import logo from '$lib/assets/logo.svg';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import { BASE_PATH, NAV_ITEMS } from './nav';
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
				<!-- Lands on the enrichments home with the contact-info card preselected. -->
				<Sidebar.MenuButton variant="outline" tooltipContent="New enrichment">
					{#snippet child({ props })}
						<a href="{resolve('/v1/enrichments')}?kind=contact-info" {...props}>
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
				</Sidebar.Menu>
			</Sidebar.GroupContent>
		</Sidebar.Group>
	</Sidebar.Content>

	<Sidebar.Footer>
		<Badge
			variant="yellow"
			size="lg"
			class="justify-center gap-1.5 border-credits-200 bg-credits-50 py-1.5 text-sm text-credits-900 group-data-[collapsible=icon]:hidden"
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

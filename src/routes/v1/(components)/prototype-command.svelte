<script lang="ts">
	import * as Command from '$lib/components/ui/command';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import {
		CRM_AUTOMATION_DESIGNS,
		CRM_DESIGNS,
		CRM_TAB_MODES,
		ENRICHMENT_DESIGNS,
		ENRICHMENT_FLOWS,
		ENRICHMENT_STAT_DESIGNS,
		NAV_DESIGNS,
		prototypeSettings,
		TYPE_CHIP_STYLES,
		type CrmAutomationDesign,
		type CrmDesign,
		type CrmTabMode,
		type EnrichmentDesign,
		type EnrichmentFlow,
		type EnrichmentStatDesign,
		type NavDesign,
		type TypeChipStyle
	} from './prototype-settings.svelte';

	let open = $state(false);

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
			event.preventDefault();
			open = !open;
		}
	}

	function run(action: () => void) {
		action();
		open = false;
	}

	/**
	 * One radio group of settings. `section` is the top-level group; `subgroup`
	 * (when present) renders after it in the heading, breadcrumb-style. Real
	 * cmdk group nesting would break search filtering — items only register
	 * with their closest group, so a parent group with no direct items hides
	 * (with everything in it) as soon as a search starts. The groups therefore
	 * stay flat and only the heading is layered; section and subgroup names
	 * double as search keywords for the items they contain.
	 */
	interface SettingsGroup {
		section: string;
		subgroup?: string;
		options: ReadonlyArray<{ id: string; label: string }>;
		active: () => string;
		select: (id: string) => void;
	}

	const GROUPS: SettingsGroup[] = [
		{
			section: 'Navigation',
			options: NAV_DESIGNS,
			active: () => prototypeSettings.navDesign,
			select: (id) => prototypeSettings.setNavDesign(id as NavDesign)
		},
		{
			section: 'Navigation',
			subgroup: 'CRM tab',
			options: CRM_TAB_MODES,
			active: () => prototypeSettings.crmTab,
			select: (id) => prototypeSettings.setCrmTab(id as CrmTabMode)
		},
		{
			section: 'Enrichments',
			subgroup: 'New enrichment flow',
			options: ENRICHMENT_FLOWS,
			active: () => prototypeSettings.enrichmentFlow,
			select: (id) => prototypeSettings.setEnrichmentFlow(id as EnrichmentFlow)
		},
		{
			section: 'Enrichments',
			subgroup: 'Type colors',
			options: TYPE_CHIP_STYLES,
			active: () => prototypeSettings.typeChipStyle,
			select: (id) => prototypeSettings.setTypeChipStyle(id as TypeChipStyle)
		},
		{
			section: 'Lists',
			subgroup: 'Enrichment details',
			options: ENRICHMENT_DESIGNS,
			active: () => prototypeSettings.enrichmentDesign,
			select: (id) => prototypeSettings.setEnrichmentDesign(id as EnrichmentDesign)
		},
		{
			section: 'Lists',
			subgroup: 'Stats cards',
			options: ENRICHMENT_STAT_DESIGNS,
			active: () => prototypeSettings.enrichmentStatDesign,
			select: (id) => prototypeSettings.setEnrichmentStatDesign(id as EnrichmentStatDesign)
		},
		{
			section: 'CRM',
			subgroup: 'Page design',
			options: CRM_DESIGNS,
			active: () => prototypeSettings.crmDesign,
			select: (id) => prototypeSettings.setCrmDesign(id as CrmDesign)
		},
		{
			section: 'CRM',
			subgroup: 'Automation details',
			options: CRM_AUTOMATION_DESIGNS,
			active: () => prototypeSettings.crmAutomationDesign,
			select: (id) => prototypeSettings.setCrmAutomationDesign(id as CrmAutomationDesign)
		}
		// The CRM sync-state group is still a draft, hidden for now.
	];
</script>

<svelte:window onkeydown={handleKeydown} />

<Command.Dialog
	bind:open
	title="Prototype settings"
	description="Tweak prototype settings, like the navigation design."
>
	<Command.Input placeholder="Search prototype settings..." />
	<Command.List>
		<Command.Empty>No results found.</Command.Empty>
		{#each GROUPS as group (group.section + '/' + (group.subgroup ?? ''))}
			<Command.Group value={[group.section, group.subgroup].filter(Boolean).join(' ')}>
				<div class="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-muted-foreground">
					{#if group.subgroup}
						<span class="opacity-60">{group.section}</span>
						<Icon name="chevron_right" class="text-[14px] opacity-40" />
						<span>{group.subgroup}</span>
					{:else}
						{group.section}
					{/if}
				</div>
				{#each group.options as option (option.id)}
					{@const active = option.id === group.active()}
					<Command.Item
						keywords={[group.section, ...(group.subgroup ? [group.subgroup] : [])]}
						onSelect={() => run(() => group.select(option.id))}
					>
						<Icon
							name={active ? 'radio_button_checked' : 'radio_button_unchecked'}
							class={['text-[16px]', active ? 'text-primary' : 'opacity-60']}
						/>
						{option.label}
					</Command.Item>
				{/each}
			</Command.Group>
		{/each}
	</Command.List>
</Command.Dialog>

<script lang="ts">
	import * as Command from '$lib/components/ui/command';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { CRM_SYNC_STATUSES, crmSync } from './crm-sync.svelte';
	import { ENRICHMENT_DESIGNS, NAV_DESIGNS, prototypeSettings } from './prototype-settings.svelte';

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
</script>

<svelte:window onkeydown={handleKeydown} />

<Command.Dialog
	bind:open
	title="Prototype settings"
	description="Tweak prototype settings, like the navigation design."
>
	<Command.Input placeholder="Type a command or search..." />
	<Command.List>
		<Command.Empty>No results found.</Command.Empty>
		<Command.Group heading="Navigation">
			{#each NAV_DESIGNS as design (design.id)}
				{@const active = design.id === prototypeSettings.navDesign}
				<Command.Item onSelect={() => run(() => prototypeSettings.setNavDesign(design.id))}>
					<Icon
						name={active ? 'radio_button_checked' : 'radio_button_unchecked'}
						class={['text-[16px]', active ? 'text-primary' : 'opacity-60']}
					/>
					{design.label}
				</Command.Item>
			{/each}
		</Command.Group>
		<Command.Group heading="Enrichment details">
			{#each ENRICHMENT_DESIGNS as design (design.id)}
				{@const active = design.id === prototypeSettings.enrichmentDesign}
				<Command.Item onSelect={() => run(() => prototypeSettings.setEnrichmentDesign(design.id))}>
					<Icon
						name={active ? 'radio_button_checked' : 'radio_button_unchecked'}
						class={['text-[16px]', active ? 'text-primary' : 'opacity-60']}
					/>
					{design.label}
				</Command.Item>
			{/each}
		</Command.Group>
		<Command.Group heading="CRM sync state">
			{#each CRM_SYNC_STATUSES as status (status.id)}
				{@const active = status.id === crmSync.status}
				<Command.Item onSelect={() => run(() => (crmSync.status = status.id))}>
					<Icon
						name={active ? 'radio_button_checked' : 'radio_button_unchecked'}
						class={['text-[16px]', active ? 'text-primary' : 'opacity-60']}
					/>
					{status.label}
				</Command.Item>
			{/each}
		</Command.Group>
	</Command.List>
</Command.Dialog>

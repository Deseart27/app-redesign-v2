<script lang="ts" module>
	import { page } from '$app/state';
	import { CRM_ENRICHMENT_KINDS, type CrmEnrichmentKind } from './crm-enrichment-kinds';
	import { prototypeSettings, typeChip } from './prototype-settings.svelte';

	/**
	 * Starter cards — shared by the dialog's sidebar and the enrichments
	 * home grid. Same type vocabulary as the Type filter and the wizard.
	 */
	export const ENRICHMENT_CARDS: Array<{
		kind: 'contact-info' | 'reverse-lookup' | 'crm';
		icon: string;
		chip: string;
		type: string;
		title: string;
		description: string;
		isNew: boolean;
	}> = [
		{
			kind: 'contact-info',
			icon: 'send',
			get chip() {
				return typeChip('bg-fe-brand-100 text-fe-brand-600');
			},
			type: 'Contact enrichment',
			title: 'Enrich emails and phone numbers',
			description:
				'Enrich your leads with verified phone numbers, emails and complete B2B profile.',
			isNew: false
		},
		{
			kind: 'reverse-lookup',
			icon: 'person_search',
			get chip() {
				return typeChip('bg-pink-100 text-pink-500');
			},
			type: 'Reverse email lookup',
			title: 'Enrich B2B profiles behind emails',
			description:
				'Get the full B2B contact and company profile behind any email — work or personal.',
			isNew: false
		},
		{
			kind: 'crm',
			icon: 'folder_shared',
			get chip() {
				return typeChip('bg-orange-100 text-orange-500');
			},
			type: 'CRM enrichment',
			title: 'Enrich CRM',
			description:
				'Enrich stale records in your CRM with the latest contact information and B2B profile data.',
			isNew: true
		}
	];

	/**
	 * Footer action chip per starter card — shared by the Search home and
	 * Enrichments home grids. The contact cards jump straight to the CSV
	 * flow; the CRM chip opens the same wizard as the card itself.
	 */
	export const CARD_ACTIONS: Record<
		(typeof ENRICHMENT_CARDS)[number]['kind'],
		{ icon: string; label: string; input: 'manual' | 'csv' }
	> = {
		'contact-info': { icon: 'upload', label: 'Upload file', input: 'csv' },
		'reverse-lookup': { icon: 'upload', label: 'Upload file', input: 'csv' },
		crm: { icon: 'power', label: 'Connect HubSpot or Salesforce', input: 'manual' }
	};

	/**
	 * Href that starts an enrichment of the given kind, following the
	 * prototype's "New enrichment flow" setting:
	 * - inline: navigates to the per-type wizard page.
	 * - dialog: query-only href that opens the dialog on the current page —
	 *   the dialog lives in the v1 layout and follows ?kind wherever it
	 *   appears. Other query params (e.g. the leads pages' ?job) are kept.
	 */
	export function enrichmentHref(kind: string, input: 'manual' | 'csv' = 'manual'): string {
		if (prototypeSettings.enrichmentFlow === 'inline') {
			return `/v1/enrichments/new/${kind}${input === 'csv' ? '?input=csv' : ''}`;
		}
		const params = new URLSearchParams(page.url.search);
		params.set('kind', kind);
		if (input === 'csv') params.set('input', 'csv');
		else params.delete('input');
		// The CRM kind preset only means something on the CRM wizard.
		if (kind !== 'crm') params.delete('crm');
		return `?${params}`;
	}

	/**
	 * Href that starts a CRM enrichment of the given kind (one-shot /
	 * scheduled / automatic), following the same "New enrichment flow"
	 * setting: the per-kind wizard page under /v1/crm/new, or the wizard
	 * dialog preset to the kind via ?kind=crm&crm=….
	 */
	export function crmEnrichmentHref(kind: CrmEnrichmentKind): string {
		if (prototypeSettings.enrichmentFlow === 'inline') {
			return `/v1/crm/new/${kind}`;
		}
		const params = new URLSearchParams(page.url.search);
		params.set('kind', 'crm');
		if (kind === 'one-shot') params.delete('crm');
		else params.set('crm', kind);
		params.delete('input');
		return `?${params}`;
	}

	/**
	 * Href for the "New enrichment" nav buttons (navbar / sidebar): opens the
	 * dialog in place, or lands on the Enrichments home in the inline flow,
	 * where the starter cards lead to the per-type wizard pages.
	 */
	export function newEnrichmentEntryHref(): string {
		return prototypeSettings.enrichmentFlow === 'dialog'
			? enrichmentHref('contact-info')
			: '/v1/enrichments';
	}
</script>

<script lang="ts">
	import { cubicOut } from 'svelte/easing';
	import { scale } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import * as Dialog from '$lib/components/ui/dialog';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import { cn } from '$lib/utils';
	import CrmEnrichmentWizard from '../crm/(components)/crm-enrichment-wizard.svelte';
	import EnrichmentWizard, {
		type WizardKind
	} from '../enrichments/(components)/enrichment-wizard.svelte';
	import { gotoJobLeads } from './enrichments-state.svelte';

	// The dialog is driven entirely by the URL (?kind=…&input=csv), so deep
	// links and the back button both work, from any page under /v1.
	const selectedKind = $derived.by<WizardKind | 'crm' | null>(() => {
		const kind = page.url.searchParams.get('kind');
		return kind === 'contact-info' || kind === 'reverse-lookup' || kind === 'crm' ? kind : null;
	});
	const selectedInputMode = $derived(
		page.url.searchParams.get('input') === 'csv' ? 'csv' : 'manual'
	);
	// CRM wizard preset (?crm=scheduled…), set by the CRM page's starter cards.
	const selectedCrmKind = $derived.by<CrmEnrichmentKind>(() => {
		const value = page.url.searchParams.get('crm');
		return CRM_ENRICHMENT_KINDS.some((card) => card.kind === value)
			? (value as CrmEnrichmentKind)
			: 'one-shot';
	});

	// Opened from the CRM page's starter cards, the sidebar switches between
	// the three CRM kinds instead of the enrichment types — the vocabulary
	// the user just clicked. Elsewhere (navbar, leads pages) the generic
	// type cards stay, so "Enrich CRM" remains reachable and escapable.
	const crmSidebar = $derived(selectedKind === 'crm' && page.url.pathname.startsWith('/v1/crm'));

	/** One card shape for both sidebar variants — same anatomy either way. */
	const sidebarCards = $derived.by(() => {
		if (crmSidebar) {
			return CRM_ENRICHMENT_KINDS.map((card) => ({
				key: `crm-${card.kind}`,
				href: crmEnrichmentHref(card.kind),
				selected: card.kind === selectedCrmKind,
				icon: card.icon,
				chip: card.chip,
				title: card.title,
				description: card.description
			}));
		}
		return ENRICHMENT_CARDS.map((card) => ({
			key: card.kind,
			href: enrichmentHref(card.kind, 'manual'),
			selected: card.kind === selectedKind,
			icon: card.icon,
			chip: card.chip,
			title: card.title,
			description: card.description
		}));
	});

	/** Closes by dropping the wizard params — stays on the current page. */
	function closeDialog() {
		const url = new URL(page.url);
		url.searchParams.delete('kind');
		url.searchParams.delete('input');
		url.searchParams.delete('crm');
		goto(`${url.pathname}${url.search}`, { noScroll: true, keepFocus: true });
	}
</script>

<!-- Not keyed on purpose: switching sidebar cards (or the Upload chip)
     updates the wizard props in place, so everything entered so far is
     kept. In the inline flow the wizard lives on /v1/enrichments/new/[kind]
     pages instead, and ?kind deep links are forwarded there by the
     enrichments home. -->
<Dialog.Root
	open={prototypeSettings.enrichmentFlow === 'dialog' && selectedKind !== null}
	onOpenChange={(open) => {
		if (!open) closeDialog();
	}}
>
	<!-- The dialog's built-in close button floats at a fixed top-4 right-4,
	     which misaligns with the wizards' h-12 steps bar — the wizards render
	     their own close button (via onExit), centered in that bar instead. -->
	<Dialog.Content
		showCloseButton={false}
		class="max-h-[85svh] gap-0 overflow-hidden p-0 sm:max-w-4xl md:grid-cols-[320px_1fr] md:grid-rows-[minmax(0,1fr)]"
	>
		<!-- Sidebar: switch the enrichment type without leaving the dialog. -->
		<aside class="flex flex-col gap-4 overflow-y-auto border-r border-border bg-fe-grey-50 p-5">
			<div class="flex flex-col gap-1">
				<span class="text-sm text-fe-grey-600">
					{crmSidebar ? 'New CRM enrichment' : 'New enrichment'}
				</span>
				<Dialog.Title class="text-lg">
					{crmSidebar ? 'How should it run?' : 'What do you want to do?'}
				</Dialog.Title>
			</div>
			<nav class="flex flex-col gap-3">
				{#each sidebarCards as card (card.key)}
					{@const selected = card.selected}
					<a
						href={card.href}
						data-sveltekit-noscroll
						aria-current={selected ? 'true' : undefined}
						class={cn(
							'relative flex flex-col items-start gap-3 rounded-xl border bg-white p-4 shadow-xs transition-[border-color,box-shadow]',
							selected
								? 'border-fe-brand-400 shadow-[0px_0px_0px_3px_var(--color-fe-brand-100)]'
								: 'border-border hover:bg-muted'
						)}
					>
						<span class={cn('flex size-6 items-center justify-center rounded-sm', card.chip)}>
							<Icon name={card.icon} class="text-[18px]" />
						</span>
						{#if selected}
							<span
								class="absolute top-[15px] right-[15px] flex size-4 items-center justify-center rounded-full bg-fe-brand-500 text-white ring-2 ring-fe-brand-200 ring-offset-1"
								in:scale={{ start: 0.6, duration: 150, easing: cubicOut }}
							>
								<Icon name="check" class="text-[14px]" />
							</span>
						{/if}
						<div class="flex flex-col gap-1">
							<h3 class="text-sm font-medium text-fe-grey-900">{card.title}</h3>
							<p class="text-xs leading-relaxed text-fe-grey-700">{card.description}</p>
						</div>
					</a>
				{/each}
			</nav>
		</aside>

		<!-- The wizards bring their own steps header and actions footer (flat
		     rows on the card); only their middle section scrolls. -->
		<div class="flex flex-col overflow-hidden">
			{#if selectedKind === 'crm'}
				<!-- Opens the first started job's people — navigating away drops
				     ?kind, which closes the dialog. -->
				<CrmEnrichmentWizard
					framed
					kind={selectedCrmKind}
					onExit={closeDialog}
					onStarted={(jobs) => (jobs[0] ? goto(`/v1/enrichments/${jobs[0].id}`) : closeDialog())}
				/>
			{:else if selectedKind}
				<EnrichmentWizard
					framed
					initialKind={selectedKind}
					initialInputMode={selectedInputMode}
					onExit={closeDialog}
					onStarted={(job) => goto(`/v1/enrichments/${job.id}`)}
				/>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>

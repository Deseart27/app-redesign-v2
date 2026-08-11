/**
 * Prototype-only settings, tweakable at runtime through the command palette
 * (Cmd+K). Persisted to localStorage so a chosen variant survives reloads.
 */

export const NAV_DESIGNS = [
	{ id: 'navbar', label: 'Navbar' },
	{ id: 'sidebar', label: 'Sidebar' }
] as const;

export type NavDesign = (typeof NAV_DESIGNS)[number]['id'];

/**
 * Where the enrichment details live on the Lists page. The stats and the
 * job history aren't independent: history in the table header only works
 * with the stats there too (no sidebar left to hold them), so the three
 * valid combinations are one setting.
 */
export const ENRICHMENT_DESIGNS = [
	{ id: 'sidebar', label: 'Show stats in sidebar' },
	{ id: 'header', label: 'Show stats in table header' },
	{ id: 'header-full', label: 'Show stats & history in table header' }
] as const;

export type EnrichmentDesign = (typeof ENRICHMENT_DESIGNS)[number]['id'];

/**
 * How the new-enrichment wizard opens: inline pages under
 * /v1/enrichments/new/[kind] (entry points land on the Enrichments home),
 * or the layout-level dialog driven by ?kind on any page.
 */
export const ENRICHMENT_FLOWS = [
	{ id: 'inline', label: 'Inline' },
	{ id: 'dialog', label: 'Dialog' }
] as const;

export type EnrichmentFlow = (typeof ENRICHMENT_FLOWS)[number]['id'];

/**
 * Whether the CRM tab (with its divider) shows in the main navigation.
 * Shown by default; can be hidden through the command palette.
 */
export const CRM_TAB_MODES = [
	{ id: 'hidden', label: 'Hidden' },
	{ id: 'shown', label: 'Shown' }
] as const;

export type CrmTabMode = (typeof CRM_TAB_MODES)[number]['id'];

/**
 * What the CRM tab is. Advanced: the full CRM experience — mirrored
 * contacts/accounts tables and HubSpot lists (the tab lands on the
 * contacts table). Simple: one enrichments-style page at /v1/crm (a
 * history of CRM runs + a wizard to start new ones); the advanced views
 * stay reachable by URL.
 */
export const CRM_DESIGNS = [
	{ id: 'full', label: 'Advanced' },
	{ id: 'simple', label: 'Simple' }
] as const;

export type CrmDesign = (typeof CRM_DESIGNS)[number]['id'];

/**
 * Whether enrichment types (the starter cards, Type filter options, CRM run
 * kinds) wear their own identity color or a uniform grey — greying them
 * reserves color for user-created lists.
 */
export const TYPE_CHIP_STYLES = [
	{ id: 'grey', label: 'Grey' },
	{ id: 'colored', label: 'Colored' }
] as const;

export type TypeChipStyle = (typeof TYPE_CHIP_STYLES)[number]['id'];

const STORAGE_KEY = 'fe-prototype:nav-design';
const DEFAULT_NAV_DESIGN: NavDesign = 'navbar';

const ENRICHMENT_STORAGE_KEY = 'fe-prototype:enrichment-design';
const DEFAULT_ENRICHMENT_DESIGN: EnrichmentDesign = 'header';

const ENRICHMENT_FLOW_STORAGE_KEY = 'fe-prototype:enrichment-flow';
const DEFAULT_ENRICHMENT_FLOW: EnrichmentFlow = 'inline';

const CRM_TAB_STORAGE_KEY = 'fe-prototype:crm-tab';
const DEFAULT_CRM_TAB: CrmTabMode = 'shown';

const CRM_DESIGN_STORAGE_KEY = 'fe-prototype:crm-design';
const DEFAULT_CRM_DESIGN: CrmDesign = 'simple';

const TYPE_CHIP_STORAGE_KEY = 'fe-prototype:type-chip-style';
const DEFAULT_TYPE_CHIP_STYLE: TypeChipStyle = 'grey';

function isNavDesign(value: string): value is NavDesign {
	return NAV_DESIGNS.some((design) => design.id === value);
}

function isEnrichmentDesign(value: string): value is EnrichmentDesign {
	return ENRICHMENT_DESIGNS.some((design) => design.id === value);
}

function isEnrichmentFlow(value: string): value is EnrichmentFlow {
	return ENRICHMENT_FLOWS.some((flow) => flow.id === value);
}

function isCrmTabMode(value: string): value is CrmTabMode {
	return CRM_TAB_MODES.some((mode) => mode.id === value);
}

function isCrmDesign(value: string): value is CrmDesign {
	return CRM_DESIGNS.some((design) => design.id === value);
}

function isTypeChipStyle(value: string): value is TypeChipStyle {
	return TYPE_CHIP_STYLES.some((style) => style.id === value);
}

class PrototypeSettings {
	navDesign = $state<NavDesign>(DEFAULT_NAV_DESIGN);
	enrichmentDesign = $state<EnrichmentDesign>(DEFAULT_ENRICHMENT_DESIGN);
	enrichmentFlow = $state<EnrichmentFlow>(DEFAULT_ENRICHMENT_FLOW);
	crmTab = $state<CrmTabMode>(DEFAULT_CRM_TAB);
	crmDesign = $state<CrmDesign>(DEFAULT_CRM_DESIGN);
	typeChipStyle = $state<TypeChipStyle>(DEFAULT_TYPE_CHIP_STYLE);

	constructor() {
		// Module state is created on the server too, where localStorage doesn't exist.
		if (typeof localStorage === 'undefined') return;
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored !== null && isNavDesign(stored)) this.navDesign = stored;
		const storedEnrichment = localStorage.getItem(ENRICHMENT_STORAGE_KEY);
		if (storedEnrichment !== null && isEnrichmentDesign(storedEnrichment)) {
			this.enrichmentDesign = storedEnrichment;
		}
		const storedFlow = localStorage.getItem(ENRICHMENT_FLOW_STORAGE_KEY);
		if (storedFlow !== null && isEnrichmentFlow(storedFlow)) {
			this.enrichmentFlow = storedFlow;
		}
		const storedCrmTab = localStorage.getItem(CRM_TAB_STORAGE_KEY);
		if (storedCrmTab !== null && isCrmTabMode(storedCrmTab)) {
			this.crmTab = storedCrmTab;
		}
		const storedCrmDesign = localStorage.getItem(CRM_DESIGN_STORAGE_KEY);
		if (storedCrmDesign !== null && isCrmDesign(storedCrmDesign)) {
			this.crmDesign = storedCrmDesign;
		}
		const storedTypeChipStyle = localStorage.getItem(TYPE_CHIP_STORAGE_KEY);
		if (storedTypeChipStyle !== null && isTypeChipStyle(storedTypeChipStyle)) {
			this.typeChipStyle = storedTypeChipStyle;
		}
	}

	setNavDesign(design: NavDesign) {
		this.navDesign = design;
		localStorage.setItem(STORAGE_KEY, design);
	}

	/** Switches to the next navigation design in the list. */
	cycleNavDesign() {
		const index = NAV_DESIGNS.findIndex((design) => design.id === this.navDesign);
		this.setNavDesign(NAV_DESIGNS[(index + 1) % NAV_DESIGNS.length].id);
	}

	setEnrichmentDesign(design: EnrichmentDesign) {
		this.enrichmentDesign = design;
		localStorage.setItem(ENRICHMENT_STORAGE_KEY, design);
	}

	setEnrichmentFlow(flow: EnrichmentFlow) {
		this.enrichmentFlow = flow;
		localStorage.setItem(ENRICHMENT_FLOW_STORAGE_KEY, flow);
	}

	setCrmTab(mode: CrmTabMode) {
		this.crmTab = mode;
		localStorage.setItem(CRM_TAB_STORAGE_KEY, mode);
	}

	setCrmDesign(design: CrmDesign) {
		this.crmDesign = design;
		localStorage.setItem(CRM_DESIGN_STORAGE_KEY, design);
	}

	setTypeChipStyle(style: TypeChipStyle) {
		this.typeChipStyle = style;
		localStorage.setItem(TYPE_CHIP_STORAGE_KEY, style);
	}
}

export const prototypeSettings = new PrototypeSettings();

/**
 * Resolves an enrichment type's chip classes per the "Type colors" setting:
 * the given identity color when colored, the uniform grey chip otherwise.
 * Call from a reactive context (metadata getters, templates) so chips follow
 * the toggle live.
 */
export function typeChip(colored: string): string {
	return prototypeSettings.typeChipStyle === 'colored'
		? colored
		: 'bg-fe-grey-100 text-fe-grey-600';
}

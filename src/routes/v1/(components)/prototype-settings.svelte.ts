/**
 * Prototype-only settings, tweakable at runtime through the command palette
 * (Cmd+K). Persisted to localStorage so a chosen variant survives reloads.
 */

export const NAV_DESIGNS = [
	{ id: 'navbar', label: 'Navbar' },
	{ id: 'sidebar', label: 'Sidebar' }
] as const;

export type NavDesign = (typeof NAV_DESIGNS)[number]['id'];

export const ENRICHMENT_DESIGNS = [
	{ id: 'sidebar', label: 'Stats in sidebar' },
	{ id: 'header', label: 'Stats in table header' }
] as const;

export type EnrichmentDesign = (typeof ENRICHMENT_DESIGNS)[number]['id'];

export const CRM_DESIGNS = [
	{ id: 'full', label: 'Advanced' },
	{ id: 'simple', label: 'Simple' }
] as const;

export type CrmDesign = (typeof CRM_DESIGNS)[number]['id'];

const STORAGE_KEY = 'fe-prototype:nav-design';
const DEFAULT_NAV_DESIGN: NavDesign = 'navbar';

const ENRICHMENT_STORAGE_KEY = 'fe-prototype:enrichment-design';
const DEFAULT_ENRICHMENT_DESIGN: EnrichmentDesign = 'header';

const CRM_STORAGE_KEY = 'fe-prototype:crm-design';
const DEFAULT_CRM_DESIGN: CrmDesign = 'full';

function isNavDesign(value: string): value is NavDesign {
	return NAV_DESIGNS.some((design) => design.id === value);
}

function isEnrichmentDesign(value: string): value is EnrichmentDesign {
	return ENRICHMENT_DESIGNS.some((design) => design.id === value);
}

function isCrmDesign(value: string): value is CrmDesign {
	return CRM_DESIGNS.some((design) => design.id === value);
}

class PrototypeSettings {
	navDesign = $state<NavDesign>(DEFAULT_NAV_DESIGN);
	enrichmentDesign = $state<EnrichmentDesign>(DEFAULT_ENRICHMENT_DESIGN);
	crmDesign = $state<CrmDesign>(DEFAULT_CRM_DESIGN);

	constructor() {
		// Module state is created on the server too, where localStorage doesn't exist.
		if (typeof localStorage === 'undefined') return;
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored !== null && isNavDesign(stored)) this.navDesign = stored;
		const storedEnrichment = localStorage.getItem(ENRICHMENT_STORAGE_KEY);
		if (storedEnrichment !== null && isEnrichmentDesign(storedEnrichment)) {
			this.enrichmentDesign = storedEnrichment;
		}
		const storedCrm = localStorage.getItem(CRM_STORAGE_KEY);
		if (storedCrm !== null && isCrmDesign(storedCrm)) this.crmDesign = storedCrm;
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

	setCrmDesign(design: CrmDesign) {
		this.crmDesign = design;
		localStorage.setItem(CRM_STORAGE_KEY, design);
	}
}

export const prototypeSettings = new PrototypeSettings();

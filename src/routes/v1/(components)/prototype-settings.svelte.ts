/**
 * Prototype-only settings, tweakable at runtime through the command palette
 * (Cmd+K). Persisted to localStorage so a chosen variant survives reloads.
 */

export const NAV_DESIGNS = [
	{ id: 'sidebar', label: 'Sidebar' },
	{ id: 'navbar', label: 'Navbar' }
] as const;

export type NavDesign = (typeof NAV_DESIGNS)[number]['id'];

const STORAGE_KEY = 'fe-prototype:nav-design';
const DEFAULT_NAV_DESIGN: NavDesign = 'sidebar';

function isNavDesign(value: string): value is NavDesign {
	return NAV_DESIGNS.some((design) => design.id === value);
}

class PrototypeSettings {
	navDesign = $state<NavDesign>(DEFAULT_NAV_DESIGN);

	constructor() {
		// Module state is created on the server too, where localStorage doesn't exist.
		if (typeof localStorage === 'undefined') return;
		const stored = localStorage.getItem(STORAGE_KEY);
		if (stored !== null && isNavDesign(stored)) this.navDesign = stored;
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
}

export const prototypeSettings = new PrototypeSettings();

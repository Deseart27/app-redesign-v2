import { getContext, setContext } from 'svelte';
import {
	basePath,
	createList,
	crmBasePath,
	crmDb,
	crmListPath,
	db,
	deleteList,
	jobUpdatedAt,
	listPath,
	startContactsEnrichment,
	startCrmEnrichmentJob,
	type Company,
	type Contact,
	type ContactList,
	type EnrichmentJob,
	type EnrichmentTarget,
	type ListType
} from '$lib/data/contacts.svelte';
import type { ColumnFilter } from './filters';
import { crmFiltersUi, filtersUi } from './filters-state.svelte';

/**
 * The data source behind the leads UI. The Leads and CRM sections render the
 * exact same components (lists sidebar, tables, header, filters, enrichments
 * panel); the surface is what points them at the right store, URLs and
 * enrichment pipeline. Components read it from context and fall back to the
 * leads surface, so everything outside the CRM section works unchanged.
 */
export interface LeadsSurface {
	id: 'leads' | 'crm';
	/** Copy for the sidebar tab strip, the pinned "All" items and the tables. */
	labels: {
		people: string;
		companies: string;
		/** Table header title on the section roots (the "All" views). */
		peopleTitle: string;
		companiesTitle: string;
		allPeople: string;
		allPeopleDescription: string;
		allCompanies: string;
		allCompaniesDescription: string;
		/** The "add to list" action — CRM lists live in HubSpot. */
		addToList: string;
		/** The sidebar's create-list button. */
		newList: string;
	};
	readonly lists: ContactList[];
	readonly contacts: Contact[];
	readonly companies: Company[];
	/** Jobs surfaced in this section's enrichments panel. */
	readonly jobs: EnrichmentJob[];
	/** Column filters — one set per surface, so Leads and CRM don't share them. */
	readonly filters: { people: ColumnFilter[]; company: ColumnFilter[] };
	basePath(type: ListType): string;
	listPath(list: ContactList): string;
	createList(
		type: ListType,
		init?: Partial<Pick<ContactList, 'name' | 'icon' | 'color'>>
	): ContactList;
	deleteList(listId: string): void;
	startEnrichment(contacts: Contact[], targets: EnrichmentTarget[], listId?: string): EnrichmentJob;
	/** Pushing to HubSpot makes no sense on data that came from HubSpot. */
	canPushToCrm: boolean;
}

export const LEADS_SURFACE: LeadsSurface = {
	id: 'leads',
	labels: {
		people: 'Contacts',
		companies: 'Companies',
		peopleTitle: 'All contacts',
		companiesTitle: 'All companies',
		allPeople: 'All contacts',
		allPeopleDescription: 'Everyone in your workspace',
		allCompanies: 'All companies',
		allCompaniesDescription: 'Every company in your workspace',
		addToList: 'Add to list',
		newList: 'New list'
	},
	get lists() {
		return db.lists;
	},
	get contacts() {
		return db.contacts;
	},
	get companies() {
		return db.companies;
	},
	// CRM runs' members are CRM contacts — filtering by them here would only
	// ever show an empty table.
	get jobs() {
		return db.enrichments.filter((job) => job.type !== 'crm');
	},
	get filters() {
		return filtersUi;
	},
	basePath,
	listPath,
	createList: (type, init) => createList(type, init),
	deleteList,
	startEnrichment: (contacts, targets, listId) =>
		startContactsEnrichment(contacts, targets, 'Manual', listId),
	canPushToCrm: true
};

export const CRM_SURFACE: LeadsSurface = {
	id: 'crm',
	labels: {
		people: 'Contacts',
		companies: 'Accounts',
		peopleTitle: 'CRM contacts',
		companiesTitle: 'CRM accounts',
		allPeople: 'CRM contacts',
		allPeopleDescription: 'Everyone synced from HubSpot',
		allCompanies: 'CRM accounts',
		allCompaniesDescription: 'Every account synced from HubSpot',
		addToList: 'Add to HubSpot list',
		newList: 'New HubSpot list'
	},
	get lists() {
		return crmDb.lists;
	},
	get contacts() {
		return crmDb.contacts;
	},
	get companies() {
		return crmDb.companies;
	},
	get jobs() {
		return db.enrichments.filter((job) => job.type === 'crm');
	},
	get filters() {
		return crmFiltersUi;
	},
	basePath: crmBasePath,
	listPath: crmListPath,
	createList: (type, init) => createList(type, init, crmDb.lists),
	deleteList,
	// CRM runs carry the HubSpot list's name, and their results are "written
	// back" to the CRM (the mirrored records are the CRM in this prototype).
	startEnrichment: (contacts, targets, listId) => {
		const list = crmDb.lists.find((candidate) => candidate.id === listId);
		return startCrmEnrichmentJob(contacts, targets, { listId, name: list?.name });
	},
	canPushToCrm: false
};

/**
 * The enrichment jobs shown for the current scope, newest first. Jobs and
 * lists are only related through their people: the all-people view shows
 * every job, a list page shows the jobs at least one of its members went
 * through.
 */
export function scopedJobs(surface: LeadsSurface, listId: string | undefined): EnrichmentJob[] {
	const inList = listId
		? new Set(
				surface.contacts.flatMap((contact) =>
					contact.listIds.includes(listId) ? contact.enrichmentIds : []
				)
			)
		: null;
	return surface.jobs
		.filter((job) => !inList || inList.has(job.id))
		.toSorted(
			(a, b) => new Date(jobUpdatedAt(b)).getTime() - new Date(jobUpdatedAt(a)).getTime()
		);
}

const SURFACE_CONTEXT_KEY = Symbol('leads-surface');

/** Points the leads components under the current subtree at a surface. */
export function provideSurface(surface: LeadsSurface) {
	setContext(SURFACE_CONTEXT_KEY, surface);
}

/** The surface for the current section — Leads unless a layout overrode it. */
export function getSurface(): LeadsSurface {
	return getContext<LeadsSurface | undefined>(SURFACE_CONTEXT_KEY) ?? LEADS_SURFACE;
}

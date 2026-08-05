/**
 * Mock CRM (HubSpot) data layer for CRM enrichments.
 *
 * Holds the simulated CRM contact pool the criteria builder filters, and the
 * CRM automations (scheduled / automatic enrichments). Every automation
 * execution produces a regular {@link EnrichmentJob} (type 'crm', source
 * 'HubSpot') through the shared pipeline, so runs show up in the enrichment
 * history, filters and job pages with no extra plumbing.
 *
 * This module is deliberately UI-agnostic: the CRM Enrichments page and any
 * other surface consume the same state and actions.
 */

import {
	CURRENT_USER,
	db,
	hashString,
	mulberry32,
	saveLead,
	session,
	startCrmEnrichmentJob,
	type DataMode,
	type EnrichmentJob,
	type EnrichmentTarget
} from './contacts.svelte';

// --- The simulated CRM pool -------------------------------------------------

export interface CrmContact {
	id: string;
	name: string;
	company: string;
	jobTitle: string;
	lifecycleStage: string;
	owner: string;
	/** Days since the record's last CRM activity. */
	lastActivityDays: number;
	country: string;
	industry: string;
	headcount: string;
	hasMobile: boolean;
	hasWorkEmail: boolean;
}

export const LIFECYCLE_STAGES = [
	'Subscriber',
	'Lead',
	'MQL',
	'SQL',
	'Opportunity',
	'Customer'
] as const;

const OWNERS = ['Enzo Romera', 'Benjamin Douablin', 'Sarah Chen', 'Camille Fontaine'];

const COUNTRIES = ['United States', 'France', 'United Kingdom', 'Germany', 'Spain', 'Netherlands'];

const INDUSTRIES = [
	'SaaS',
	'Fintech',
	'Healthtech',
	'E-commerce',
	'Cybersecurity',
	'Martech',
	'AI & Machine Learning',
	'Logistics'
];

const HEADCOUNTS = ['1-10', '11-50', '51-200', '201-500', '501-1,000', '1,000+'];

const JOB_TITLES = [
	'CEO',
	'CTO',
	'Head of Sales',
	'Account Executive',
	'Growth Marketer',
	'Product Manager',
	'Customer Success Manager',
	'Head of Marketing',
	'Sales Development Rep',
	'VP of Engineering',
	'Operations Manager',
	'Data Analyst'
];

const FIRST_NAMES = [
	'Adele',
	'Boris',
	'Clara',
	'Diego',
	'Elena',
	'Felix',
	'Greta',
	'Hakim',
	'Ida',
	'Joaquin',
	'Katya',
	'Lorenzo',
	'Mila',
	'Nico',
	'Odile',
	'Pierre',
	'Quinn',
	'Renata',
	'Stefan',
	'Talia',
	'Umberto',
	'Vera',
	'Willem',
	'Yara',
	'Anouk',
	'Bastien',
	'Chiara',
	'Dmitri',
	'Esme',
	'Florent'
]; // prettier-ignore

const LAST_NAMES = [
	'Arnaud',
	'Bergstrom',
	'Castillo',
	'Delacroix',
	'Eklund',
	'Ferrara',
	'Girard',
	'Hansen',
	'Ivanova',
	'Junker',
	'Kovacs',
	'Lindqvist',
	'Marchetti',
	'Nowak',
	'Ortega',
	'Perrin',
	'Ricci',
	'Sorensen',
	'Takahashi',
	'Ulrich',
	'Vasquez',
	'Wagner',
	'Ybarra',
	'Zoller'
]; // prettier-ignore

const COMPANIES = [
	'Acme Robotics',
	'Northwind Analytics',
	'BlueHarbor',
	'Vertex Systems',
	'Lumina Health',
	'CartWheel',
	'ShieldPoint',
	'AdRhythm',
	'NeuralGate',
	'FreightLine',
	'PayBridge',
	'GreenOrbit',
	'StackForge',
	'ClearLedger',
	'PulseBoard',
	'HelioSoft',
	'TidalWorks',
	'BeaconIQ',
	'RouteMinder',
	'CipherNest',
	'MarketMuse Labs',
	'Coreline',
	'SnapMetrics',
	'VaultRock'
]; // prettier-ignore

function generateCrmContacts(total: number): CrmContact[] {
	const random = mulberry32(20260805);
	const contacts: CrmContact[] = [];
	const usedNames = new Set<string>();
	for (let i = 0; i < total; i++) {
		let name: string;
		do {
			name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
		} while (usedNames.has(name));
		usedNames.add(name);
		const company = COMPANIES[Math.floor(random() * COMPANIES.length)];
		const companyHash = hashString(company);
		// Lifecycle skews toward the top of the funnel, like a real CRM.
		const stageRoll = random();
		const lifecycleStage =
			stageRoll < 0.16
				? 'Subscriber'
				: stageRoll < 0.42
					? 'Lead'
					: stageRoll < 0.62
						? 'MQL'
						: stageRoll < 0.8
							? 'SQL'
							: stageRoll < 0.91
								? 'Opportunity'
								: 'Customer';
		contacts.push({
			id: `crm-${i}`,
			name,
			company,
			jobTitle: JOB_TITLES[Math.floor(random() * JOB_TITLES.length)],
			lifecycleStage,
			owner: OWNERS[Math.floor(random() * OWNERS.length)],
			// Skew toward stale records — the reason this feature exists.
			lastActivityDays: Math.floor(random() * random() * 180),
			country: COUNTRIES[Math.floor(random() * COUNTRIES.length)],
			industry: INDUSTRIES[companyHash % INDUSTRIES.length],
			headcount: HEADCOUNTS[(companyHash >> 3) % HEADCOUNTS.length],
			hasMobile: random() < 0.4,
			hasWorkEmail: random() < 0.68
		});
	}
	return contacts;
}

/** The connected HubSpot's contacts — static for the session. */
export const CRM_CONTACTS: CrmContact[] = generateCrmContacts(180);

// --- Criteria ----------------------------------------------------------------

export type CrmPropertyKind = 'select' | 'days' | 'presence';

export interface CrmProperty {
	id: string;
	label: string;
	/** Where the property lives in the CRM — contacts or their company. */
	group: 'contact' | 'company';
	kind: CrmPropertyKind;
	/** Allowed values, for select properties. */
	options?: readonly string[];
}

export const CRM_PROPERTIES: CrmProperty[] = [
	{
		id: 'lifecycleStage',
		label: 'Lifecycle stage',
		group: 'contact',
		kind: 'select',
		options: LIFECYCLE_STAGES
	},
	{ id: 'owner', label: 'Contact owner', group: 'contact', kind: 'select', options: OWNERS },
	{ id: 'lastActivity', label: 'Last activity', group: 'contact', kind: 'days' },
	{ id: 'country', label: 'Country', group: 'contact', kind: 'select', options: COUNTRIES },
	{ id: 'mobilePhone', label: 'Mobile number', group: 'contact', kind: 'presence' },
	{ id: 'workEmail', label: 'Work email', group: 'contact', kind: 'presence' },
	{ id: 'industry', label: 'Industry', group: 'company', kind: 'select', options: INDUSTRIES },
	{
		id: 'headcount',
		label: 'Company headcount',
		group: 'company',
		kind: 'select',
		options: HEADCOUNTS
	}
];

export function crmProperty(id: string): CrmProperty | undefined {
	return CRM_PROPERTIES.find((property) => property.id === id);
}

/** Operators offered per property kind, with row-friendly labels. */
export const CRM_OPERATORS: Record<CrmPropertyKind, Array<{ value: string; label: string }>> = {
	select: [
		{ value: 'is', label: 'is' },
		{ value: 'is-not', label: 'is not' }
	],
	days: [
		{ value: 'more-than', label: 'more than' },
		{ value: 'less-than', label: 'less than' }
	],
	presence: [
		{ value: 'unknown', label: 'is unknown' },
		{ value: 'known', label: 'is known' }
	]
};

export interface CrmCriterion {
	property: string;
	operator: string;
	/** Select value, or number of days as a string — empty for presence. */
	value: string;
}

/** A fresh criterion row, defaulting to the first property's first operator. */
export function newCriterion(): CrmCriterion {
	return { property: 'lifecycleStage', operator: 'is', value: '' };
}

/** Whether a criterion has everything it needs to actually filter. */
export function isCriterionComplete(criterion: CrmCriterion): boolean {
	const property = crmProperty(criterion.property);
	if (!property) return false;
	if (property.kind === 'presence') return true;
	if (property.kind === 'days') return Number(criterion.value) > 0;
	return criterion.value !== '';
}

function selectValue(record: CrmContact, propertyId: string): string {
	switch (propertyId) {
		case 'lifecycleStage':
			return record.lifecycleStage;
		case 'owner':
			return record.owner;
		case 'country':
			return record.country;
		case 'industry':
			return record.industry;
		case 'headcount':
			return record.headcount;
		default:
			return '';
	}
}

function matchesCriterion(record: CrmContact, criterion: CrmCriterion): boolean {
	const property = crmProperty(criterion.property);
	if (!property) return true;
	switch (property.kind) {
		case 'select': {
			const actual = selectValue(record, property.id);
			return criterion.operator === 'is-not'
				? actual !== criterion.value
				: actual === criterion.value;
		}
		case 'days': {
			const days = Number(criterion.value);
			return criterion.operator === 'less-than'
				? record.lastActivityDays < days
				: record.lastActivityDays > days;
		}
		case 'presence': {
			const known = property.id === 'mobilePhone' ? record.hasMobile : record.hasWorkEmail;
			return criterion.operator === 'known' ? known : !known;
		}
	}
}

/** CRM contacts matching every *complete* criterion (AND semantics). */
export function matchingCrmContacts(criteria: CrmCriterion[]): CrmContact[] {
	const complete = criteria.filter(isCriterionComplete);
	return CRM_CONTACTS.filter((record) =>
		complete.every((criterion) => matchesCriterion(record, criterion))
	);
}

/** "Lifecycle stage is SQL", "Last activity more than 30 days ago"… */
export function criterionLabel(criterion: CrmCriterion): string {
	const property = crmProperty(criterion.property);
	if (!property) return '';
	const operator =
		CRM_OPERATORS[property.kind].find(({ value }) => value === criterion.operator)?.label ?? '';
	if (property.kind === 'presence') return `${property.label} ${operator}`;
	if (property.kind === 'days') return `${property.label} ${operator} ${criterion.value} days ago`;
	return `${property.label} ${operator} ${criterion.value}`;
}

/** Compact name suggestion for an automation, from its criteria. */
export function suggestedAutomationName(criteria: CrmCriterion[]): string {
	const complete = criteria.filter(isCriterionComplete);
	if (complete.length === 0) return 'CRM enrichment';
	const first = criterionLabel(complete[0]);
	return complete.length === 1 ? first : `${first} +${complete.length - 1}`;
}

// --- Automations ---------------------------------------------------------------

export type CrmAutomationMode = 'scheduled' | 'automatic';

export interface CrmSchedule {
	frequency: 'daily' | 'weekly';
	/** Hour of day, 0–23. Weekly automations run on Mondays. */
	hour: number;
}

export interface CrmAutomation {
	id: string;
	name: string;
	criteria: CrmCriterion[];
	targets: EnrichmentTarget[];
	/** Refresh firmographic company data alongside the contact fields. */
	companyProfile: boolean;
	mode: CrmAutomationMode;
	schedule?: CrmSchedule;
	status: 'active' | 'paused';
	createdBy: string;
	/** ISO timestamp. */
	createdAt: string;
	/** Optional FullEnrich list the enriched leads are added to. */
	listId?: string;
}

/** Relative to "now", like the contacts seeds. */
function daysAgo(days: number): string {
	return new Date(Date.now() - days * 86_400_000).toISOString();
}

/**
 * Seeded automations for mock sessions. Their historical runs live in the
 * contacts module's INITIAL_ENRICHMENTS (ids referenced by `automationId`).
 */
function seedAutomations(): CrmAutomation[] {
	return [
		{
			id: 'auto-stale-sqls',
			name: 'Stale SQLs refresh',
			criteria: [
				{ property: 'lifecycleStage', operator: 'is', value: 'SQL' },
				{ property: 'lastActivity', operator: 'more-than', value: '30' },
				{ property: 'mobilePhone', operator: 'unknown', value: '' }
			],
			targets: ['mobileNumber', 'workEmail'],
			companyProfile: true,
			mode: 'scheduled',
			schedule: { frequency: 'daily', hour: 8 },
			status: 'active',
			createdBy: CURRENT_USER,
			createdAt: daysAgo(12)
		},
		{
			id: 'auto-new-mqls',
			name: 'New MQLs auto-enrich',
			criteria: [
				{ property: 'lifecycleStage', operator: 'is', value: 'MQL' },
				{ property: 'workEmail', operator: 'unknown', value: '' }
			],
			targets: ['workEmail'],
			companyProfile: false,
			mode: 'automatic',
			status: 'active',
			createdBy: CURRENT_USER,
			createdAt: daysAgo(5)
		}
	];
}

export const crm = $state({ automations: [] as CrmAutomation[] });

let seededMode: DataMode | null = null;

/**
 * (Re)seeds the automations for the current session — idempotent, call it
 * from any component that renders CRM state. Mirrors how startSession resets
 * the contacts db: mock sessions get the seeds, scratch sessions start empty.
 */
export function syncCrmSession() {
	if (session.mode === seededMode) return;
	seededMode = session.mode;
	crm.automations = session.mode === 'mock' ? seedAutomations() : [];
}

// --- Runs ---------------------------------------------------------------------

/** Keeps prototype runs snappy even with broad criteria. */
const MAX_RUN_SIZE = 60;

function slugify(name: string): string {
	return name
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * Materializes a CRM record as a FullEnrich lead (reusing name matches) —
 * enriched CRM records are written back to HubSpot *and* land in FullEnrich.
 */
function leadFromCrmContact(record: CrmContact) {
	return saveLead({
		name: record.name,
		company: record.company,
		jobTitle: record.jobTitle,
		socialUrl: `linkedin.com/in/${slugify(record.name)}/`,
		location: record.country,
		companyHeadcount: record.headcount,
		companyLocation: '',
		companyIndustry: record.industry,
		companyFunding: ''
	});
}

function startRun(
	automation: Pick<CrmAutomation, 'targets' | 'listId'> & Partial<CrmAutomation>,
	records: CrmContact[]
): EnrichmentJob {
	return startCrmEnrichmentJob(records.map(leadFromCrmContact), automation.targets, {
		listId: automation.listId,
		name: automation.name,
		automationId: automation.id
	});
}

/** One-shot CRM enrichment on everything currently matching the criteria. */
export function startCrmOneShot(
	criteria: CrmCriterion[],
	targets: EnrichmentTarget[],
	listId?: string
): EnrichmentJob {
	const records = matchingCrmContacts(criteria).slice(0, MAX_RUN_SIZE);
	return startRun({ targets, listId }, records);
}

export interface NewCrmAutomation {
	name: string;
	criteria: CrmCriterion[];
	targets: EnrichmentTarget[];
	companyProfile: boolean;
	mode: CrmAutomationMode;
	schedule?: CrmSchedule;
	listId?: string;
}

/**
 * Creates an automation. Automatic ones fire an initial run on the records
 * that already match — from then on, new matches are enriched as they appear.
 */
export function createCrmAutomation(input: NewCrmAutomation): {
	automation: CrmAutomation;
	initialRun: EnrichmentJob | null;
} {
	const automation: CrmAutomation = {
		...input,
		id: `auto-${Date.now().toString(36)}`,
		status: 'active',
		createdBy: CURRENT_USER,
		createdAt: new Date().toISOString()
	};
	crm.automations.push(automation);
	const initialRun =
		automation.mode === 'automatic'
			? startRun(automation, matchingCrmContacts(automation.criteria).slice(0, MAX_RUN_SIZE))
			: null;
	return { automation, initialRun };
}

export function toggleCrmAutomation(automation: CrmAutomation) {
	automation.status = automation.status === 'active' ? 'paused' : 'active';
}

export function deleteCrmAutomation(automationId: string) {
	const index = crm.automations.findIndex(({ id }) => id === automationId);
	// Past runs stay in the history — only the automation itself goes.
	if (index !== -1) crm.automations.splice(index, 1);
}

/** Manual "Run now" on an automation, regardless of its schedule. */
export function runCrmAutomationNow(automation: CrmAutomation): EnrichmentJob {
	return startRun(automation, matchingCrmContacts(automation.criteria).slice(0, MAX_RUN_SIZE));
}

/** An automation's runs, newest first. */
export function crmAutomationRuns(automationId: string): EnrichmentJob[] {
	return db.enrichments
		.filter((job) => job.automationId === automationId)
		.toSorted((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// --- Schedule display ----------------------------------------------------------

/** "8:00 AM" — used by schedule labels and the wizard's hour picker. */
export function hourLabel(hour: number): string {
	const period = hour < 12 ? 'AM' : 'PM';
	const display = hour % 12 === 0 ? 12 : hour % 12;
	return `${display}:00 ${period}`;
}

/** "Daily at 8:00 AM" / "Weekly on Monday at 8:00 AM". */
export function scheduleLabel(schedule: CrmSchedule): string {
	return schedule.frequency === 'daily'
		? `Daily at ${hourLabel(schedule.hour)}`
		: `Weekly on Monday at ${hourLabel(schedule.hour)}`;
}

/** Next execution of a scheduled automation — null when paused or automatic. */
export function nextRunAt(automation: CrmAutomation): Date | null {
	if (automation.mode !== 'scheduled' || !automation.schedule) return null;
	if (automation.status !== 'active') return null;
	const now = new Date();
	const next = new Date(now);
	next.setHours(automation.schedule.hour, 0, 0, 0);
	if (automation.schedule.frequency === 'daily') {
		if (next <= now) next.setDate(next.getDate() + 1);
	} else {
		let add = (1 - next.getDay() + 7) % 7;
		if (add === 0 && next <= now) add = 7;
		next.setDate(next.getDate() + add);
	}
	return next;
}

/** "in 14h", "in 3d"… for the next scheduled run. */
export function nextRunLabel(automation: CrmAutomation): string | null {
	const next = nextRunAt(automation);
	if (!next) return null;
	const minutes = (next.getTime() - Date.now()) / 60_000;
	if (minutes < 60) return `in ${Math.max(1, Math.round(minutes))}m`;
	const hours = minutes / 60;
	if (hours < 48) return `in ${Math.round(hours)}h`;
	return `in ${Math.round(hours / 24)}d`;
}

// --- Live "automatic" trigger simulation ----------------------------------------

let autoTriggerArmed = false;

/**
 * Sells the automatic mode: a while after the CRM surfaces are first shown,
 * a few "new" CRM records match an active automatic automation and a run
 * fires on its own. Armed once per app lifetime; the callback lets the UI
 * toast about it.
 */
export function armCrmAutoTrigger(
	onRun: (job: EnrichmentJob, automation: CrmAutomation, count: number) => void,
	delayMs = 45_000
) {
	if (autoTriggerArmed) return;
	autoTriggerArmed = true;
	setTimeout(() => {
		const automation = crm.automations.find(
			(candidate) => candidate.mode === 'automatic' && candidate.status === 'active'
		);
		if (!automation) return;
		const matches = matchingCrmContacts(automation.criteria);
		if (matches.length === 0) return;
		const count = Math.min(matches.length, 3 + Math.floor(Math.random() * 3));
		const start = Math.floor(Math.random() * Math.max(1, matches.length - count));
		const job = startRun(automation, matches.slice(start, start + count));
		onRun(job, automation, count);
	}, delayMs);
}

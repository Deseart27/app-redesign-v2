/**
 * Mock data layer for the contacts prototype.
 * Everything lives in memory — edits (renames, cell edits, deletions)
 * persist for the duration of the session only.
 */

import { SvelteSet } from 'svelte/reactivity';
import { page } from '$app/state';

export type ListColor = keyof typeof LIST_COLORS;

/**
 * Full literal class strings so Tailwind can statically extract them.
 * `chip` styles the small rounded list icon, `icon` tints icons in the picker
 * grid, `swatch` is the saturated round color swatch in the picker.
 */
export const LIST_COLORS = {
	grey: {
		chip: 'bg-fe-grey-100 text-fe-grey-600',
		icon: 'text-fe-grey-600',
		swatch: 'bg-fe-grey-500'
	},
	pink: { chip: 'bg-pink-100 text-pink-400', icon: 'text-pink-400', swatch: 'bg-pink-400' },
	blue: { chip: 'bg-blue-100 text-blue-400', icon: 'text-blue-400', swatch: 'bg-blue-400' },
	yellow: {
		chip: 'bg-yellow-100 text-yellow-500',
		icon: 'text-yellow-500',
		swatch: 'bg-yellow-400'
	},
	brand: {
		chip: 'bg-fe-brand-100 text-fe-brand-500',
		icon: 'text-fe-brand-500',
		swatch: 'bg-fe-brand-500'
	},
	green: { chip: 'bg-green-100 text-green-500', icon: 'text-green-500', swatch: 'bg-green-500' },
	red: { chip: 'bg-red-100 text-red-400', icon: 'text-red-400', swatch: 'bg-red-400' },
	orange: {
		chip: 'bg-orange-100 text-orange-400',
		icon: 'text-orange-400',
		swatch: 'bg-orange-400'
	},
	teal: { chip: 'bg-teal-100 text-teal-500', icon: 'text-teal-500', swatch: 'bg-teal-500' }
} as const;

export interface ListIconOption {
	/** Material Icons Round ligature name. */
	name: string;
	/** Human-readable label — searched along with name and keywords. */
	label: string;
	keywords?: string[];
}

/** Curated Material icons for B2B lead lists, with searchable labels. */
export const LIST_ICONS: ListIconOption[] = [
	// Organizing
	{ name: 'folder', label: 'Folder' },
	{ name: 'folder_special', label: 'Starred folder' },
	{ name: 'star', label: 'Star', keywords: ['favorite'] },
	{ name: 'favorite', label: 'Heart', keywords: ['favorite', 'love'] },
	{ name: 'bookmark', label: 'Bookmark', keywords: ['save'] },
	{ name: 'label', label: 'Label', keywords: ['tag'] },
	{ name: 'category', label: 'Category', keywords: ['shapes', 'segment'] },
	{ name: 'dashboard', label: 'Dashboard', keywords: ['overview'] },
	{ name: 'push_pin', label: 'Pin' },
	{ name: 'flag', label: 'Flag', keywords: ['milestone', 'priority'] },
	{ name: 'verified', label: 'Verified', keywords: ['badge', 'check', 'qualified'] },
	{ name: 'auto_awesome', label: 'Sparkles', keywords: ['ai', 'magic', 'enrich'] },
	{ name: 'bolt', label: 'Lightning', keywords: ['energy', 'fast'] },
	{ name: 'rocket_launch', label: 'Rocket', keywords: ['launch', 'startup'] },
	{ name: 'lightbulb', label: 'Idea', keywords: ['bulb', 'innovation'] },
	{ name: 'diamond', label: 'Diamond', keywords: ['premium', 'vip'] },
	{ name: 'local_fire_department', label: 'Fire', keywords: ['hot', 'warm leads'] },
	{ name: 'eco', label: 'Leaf', keywords: ['green', 'sustainability', 'climate'] },
	{ name: 'emoji_events', label: 'Trophy', keywords: ['winner', 'award', 'won'] },
	{ name: 'workspace_premium', label: 'Medal', keywords: ['certified', 'premium'] },
	{ name: 'thumb_up', label: 'Thumbs up', keywords: ['like', 'approved'] },
	// People & roles
	{ name: 'person', label: 'Person', keywords: ['contact', 'user'] },
	{ name: 'group', label: 'People', keywords: ['team', 'contacts'] },
	{ name: 'groups', label: 'Community', keywords: ['audience', 'crowd'] },
	{ name: 'badge', label: 'ID badge', keywords: ['employee', 'name tag'] },
	{ name: 'support_agent', label: 'Support agent', keywords: ['customer service', 'headset'] },
	{ name: 'engineering', label: 'Engineer', keywords: ['developer', 'technical', 'hard hat'] },
	{ name: 'school', label: 'Graduation cap', keywords: ['education', 'university', 'alumni'] },
	{ name: 'psychology', label: 'Brain', keywords: ['mind', 'psychology', 'thinking'] },
	// Companies & industries
	{ name: 'work', label: 'Briefcase', keywords: ['job', 'business'] },
	{ name: 'business_center', label: 'Business case', keywords: ['portfolio', 'work'] },
	{ name: 'domain', label: 'Company', keywords: ['office', 'building', 'organization'] },
	{ name: 'apartment', label: 'Apartment building', keywords: ['real estate', 'property'] },
	{ name: 'corporate_fare', label: 'Corporate building', keywords: ['enterprise', 'headquarters'] },
	{ name: 'factory', label: 'Factory', keywords: ['manufacturing', 'industrial'] },
	{ name: 'storefront', label: 'Storefront', keywords: ['shop', 'retail', 'smb'] },
	{ name: 'store', label: 'Store', keywords: ['shop', 'commerce'] },
	{ name: 'precision_manufacturing', label: 'Robot arm', keywords: ['automation', 'robotics'] },
	{ name: 'local_shipping', label: 'Truck', keywords: ['logistics', 'delivery', 'freight'] },
	{ name: 'agriculture', label: 'Tractor', keywords: ['farming', 'agtech'] },
	{ name: 'construction', label: 'Tools', keywords: ['builder', 'hammer', 'wrench'] },
	{ name: 'science', label: 'Flask', keywords: ['lab', 'research', 'chemistry'] },
	{ name: 'biotech', label: 'Microscope', keywords: ['pharma', 'life science'] },
	{ name: 'medical_services', label: 'Medical bag', keywords: ['health', 'doctor', 'healthcare'] },
	{ name: 'restaurant', label: 'Restaurant', keywords: ['food', 'hospitality', 'dining'] },
	// Sales & marketing
	{ name: 'campaign', label: 'Megaphone', keywords: ['marketing', 'announcement', 'outreach'] },
	{ name: 'sell', label: 'Price tag', keywords: ['sales', 'deal', 'discount'] },
	{ name: 'shopping_cart', label: 'Shopping cart', keywords: ['ecommerce', 'buyer'] },
	{ name: 'trending_up', label: 'Growth chart', keywords: ['trend', 'increase', 'growth'] },
	{ name: 'insights', label: 'Insights', keywords: ['analytics', 'chart'] },
	{ name: 'bar_chart', label: 'Bar chart', keywords: ['analytics', 'stats'] },
	{ name: 'pie_chart', label: 'Pie chart', keywords: ['analytics', 'share'] },
	{ name: 'leaderboard', label: 'Leaderboard', keywords: ['ranking', 'top'] },
	{ name: 'track_changes', label: 'Target', keywords: ['goal', 'aim', 'icp'] },
	// Communication
	{ name: 'email', label: 'Envelope', keywords: ['mail', 'message', 'outreach'] },
	{ name: 'phone', label: 'Phone', keywords: ['call', 'dial', 'cold call'] },
	{ name: 'chat', label: 'Chat bubble', keywords: ['message', 'conversation'] },
	{ name: 'forum', label: 'Conversation', keywords: ['discussion', 'community'] },
	{ name: 'send', label: 'Paper plane', keywords: ['send', 'sequence'] },
	{ name: 'alternate_email', label: 'At sign', keywords: ['email', 'mention'] },
	{ name: 'contact_mail', label: 'Contact card', keywords: ['address book', 'crm'] },
	// Finance
	{ name: 'attach_money', label: 'Dollar', keywords: ['money', 'revenue', 'pricing'] },
	{ name: 'payments', label: 'Banknotes', keywords: ['payment', 'cash', 'fintech'] },
	{ name: 'paid', label: 'Coin', keywords: ['money', 'paid'] },
	{ name: 'savings', label: 'Piggy bank', keywords: ['savings', 'budget'] },
	{ name: 'credit_card', label: 'Credit card', keywords: ['payment', 'billing'] },
	{ name: 'account_balance', label: 'Bank', keywords: ['finance', 'institution', 'funding'] },
	{ name: 'account_balance_wallet', label: 'Wallet', keywords: ['money', 'spend'] },
	{ name: 'monetization_on', label: 'Money circle', keywords: ['revenue', 'monetize'] },
	// Tech
	{ name: 'computer', label: 'Laptop', keywords: ['device', 'it'] },
	{ name: 'memory', label: 'Chip', keywords: ['hardware', 'semiconductor', 'ai'] },
	{ name: 'cloud', label: 'Cloud', keywords: ['saas', 'hosting'] },
	{ name: 'code', label: 'Code', keywords: ['developer', 'software'] },
	{ name: 'terminal', label: 'Terminal', keywords: ['console', 'cli', 'developer'] },
	{ name: 'smartphone', label: 'Smartphone', keywords: ['mobile', 'app'] },
	{ name: 'security', label: 'Shield', keywords: ['cybersecurity', 'protection'] },
	{ name: 'lock', label: 'Lock', keywords: ['security', 'private'] },
	{ name: 'storage', label: 'Database', keywords: ['data', 'server'] },
	{ name: 'api', label: 'API', keywords: ['integration', 'developer'] },
	// Geography
	{ name: 'public', label: 'Globe', keywords: ['world', 'international', 'global'] },
	{ name: 'language', label: 'Website globe', keywords: ['web', 'international'] },
	{ name: 'map', label: 'Map', keywords: ['territory', 'region'] },
	{ name: 'place', label: 'Map pin', keywords: ['location', 'local'] },
	{ name: 'location_city', label: 'City', keywords: ['urban', 'metro'] },
	{ name: 'flight', label: 'Airplane', keywords: ['travel', 'international'] },
	{ name: 'explore', label: 'Compass', keywords: ['discover', 'navigate'] },
	{ name: 'travel_explore', label: 'Search globe', keywords: ['prospecting', 'global search'] },
	// Time & planning
	{ name: 'event', label: 'Calendar', keywords: ['date', 'meeting', 'conference'] },
	{ name: 'schedule', label: 'Clock', keywords: ['time', 'follow-up', 'later'] }
];

export type ListType = 'people' | 'company';

export interface ContactList {
	id: string;
	name: string;
	icon: string;
	color: ListColor;
	createdByMe: boolean;
	type: ListType;
	owner: string;
	/** ISO timestamp. */
	createdAt: string;
	/** ISO timestamp of the last modification — the sidebar sorts on this. */
	updatedAt: string;
}

/** Relative to "now" so date-based filters stay meaningful over time. */
function daysAgo(days: number): string {
	return new Date(Date.now() - days * 86_400_000).toISOString();
}

/** The signed-in user in the prototype — owner of "created by me" lists. */
export const CURRENT_USER = 'Enzo Romera';

export interface Contact {
	id: string;
	name: string;
	company: string;
	socialUrl: string;
	mobileNumber: string;
	workEmail: string;
	personalEmail: string;
	location: string;
	jobTitle: string;
	companyHeadcount: string;
	companyLocation: string;
	companyIndustry: string;
	companyFunding: string;
	listIds: string[];
	/** Enrichment jobs this contact was part of. */
	enrichmentIds: string[];
	/** Search database person this lead was saved from, when it came from Search. */
	searchPersonId?: string;
}

export interface Company {
	id: string;
	name: string;
	website: string;
	socialUrl: string;
	headcount: string;
	location: string;
	industry: string;
	funding: string;
	listIds: string[];
	/** Search database company this record was saved from, when it came from Search. */
	searchCompanyId?: string;
}

export type EnrichmentType = 'contact-info' | 'reverse-lookup' | 'crm';
export type EnrichmentStatus = 'completed' | 'in-progress' | 'failed';
/** Contact fields an enrichment can find. */
export type EnrichmentTarget = 'mobileNumber' | 'workEmail' | 'personalEmail';

export interface EnrichmentJob {
	id: string;
	type: EnrichmentType;
	status: EnrichmentStatus;
	/** Fields the job tried to find. */
	targets: EnrichmentTarget[];
	/** Where the input came from: 'Manual', 'CSV upload', 'Search', 'API', 'HubSpot'... */
	source: string;
	createdBy: string;
	/** ISO timestamp. */
	createdAt: string;
	/** ISO timestamp — absent while running or failed. */
	completedAt?: string;
	/** Size of the waterfall of data providers queried. */
	providersChecked: number;
	/** Fraction of contacts processed so far, 0–1. Always 1 once completed. */
	progress: number;
	/** List the job was started in (or its people were added to), if any. */
	listId?: string;
	/** Display name overriding the source-based default (CRM list runs). */
	name?: string;
	/** ISO timestamp of the last restart — date-sorted lists use it over createdAt. */
	updatedAt?: string;
	/** The CRM automation this run was spawned by, if any. */
	automationId?: string;
	/** How an automation run was triggered — absent on one-shot/manual runs. */
	trigger?: CrmTrigger;
}

export type CrmTrigger = 'scheduled' | 'automatic';

/** A job's last-activity date: the sort (and display) key of job lists. */
export function jobUpdatedAt(job: EnrichmentJob): string {
	return job.updatedAt ?? job.createdAt;
}

/** Short source labels used to build job names. */
const SOURCE_NAME_LABELS: Record<string, string> = {
	'CSV upload': 'CSV'
};

/**
 * Jobs are named after where their people came from, plus the job type:
 * "CSV enrichment", "Manual enrichment", "Search enrichment", "HubSpot
 * enrichment" — and reverse lookups keep their type in the name
 * ("CSV reverse lookup"), since their input is emails, not leads.
 * Automation runs carry their automation's name instead.
 */
export function enrichmentJobName(job: EnrichmentJob): string {
	return job.name || enrichmentSourceJobName(job);
}

/**
 * The source-based name a job gets when it has no explicit name — also used
 * as the title of named CRM jobs when a breadcrumb already shows the list.
 */
export function enrichmentSourceJobName(job: EnrichmentJob): string {
	const source = SOURCE_NAME_LABELS[job.source] ?? job.source;
	return `${source} ${job.type === 'reverse-lookup' ? 'reverse lookup' : 'enrichment'}`;
}

const INITIAL_ENRICHMENTS: EnrichmentJob[] = [
	{
		// "Manual enrichment" — a single contact enriched from the Leads table.
		id: 'enr-single-lead',
		type: 'contact-info',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail', 'personalEmail'],
		source: 'Manual',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(0.5),
		completedAt: daysAgo(0.49),
		providersChecked: 21,
		progress: 1
	},
	{
		// "CSV enrichment" — failed before processing anyone.
		id: 'enr-conference-phones',
		type: 'contact-info',
		status: 'failed',
		targets: ['mobileNumber'],
		source: 'CSV upload',
		createdBy: 'Benjamin Douablin',
		createdAt: daysAgo(60),
		providersChecked: 3,
		progress: 0
	},
	{
		// "Manual enrichment" — ran on a selection of favorites.
		id: 'enr-favorites-full',
		type: 'contact-info',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail', 'personalEmail'],
		source: 'Manual',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(1.2),
		completedAt: daysAgo(1.15),
		providersChecked: 24,
		progress: 1,
		listId: 'favorites'
	},
	{
		// "CSV enrichment" — outbound campaign input.
		id: 'enr-q3-outbound',
		type: 'contact-info',
		status: 'completed',
		targets: ['workEmail'],
		source: 'CSV upload',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(4),
		completedAt: daysAgo(3.9),
		providersChecked: 18,
		progress: 1,
		listId: 'enzos-list'
	},
	{
		// "CSV enrichment" — recruiting reaches candidates on personal
		// channels, not work email.
		id: 'enr-candidates-personal',
		type: 'contact-info',
		status: 'completed',
		targets: ['personalEmail'],
		source: 'CSV upload',
		createdBy: 'Sarah Chen',
		createdAt: daysAgo(21),
		completedAt: daysAgo(20.8),
		providersChecked: 15,
		progress: 1,
		listId: 'engineering-candidates'
	},
	{
		// "CSV reverse lookup" — webinar attendee emails, identities resolved
		// from the addresses (work email is the input, personal is an extra).
		id: 'enr-webinar-emails',
		type: 'reverse-lookup',
		status: 'completed',
		targets: ['workEmail', 'personalEmail'],
		source: 'CSV upload',
		createdBy: 'Camille Fontaine',
		createdAt: daysAgo(35),
		completedAt: daysAgo(34.9),
		providersChecked: 9,
		progress: 1
	},
	{
		// "HubSpot enrichment" — a one-shot CRM run on stale records.
		id: 'enr-hubspot-crm',
		type: 'crm',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail'],
		source: 'HubSpot',
		createdBy: 'Benjamin Douablin',
		createdAt: daysAgo(14),
		completedAt: daysAgo(13.8),
		providersChecked: 12,
		progress: 1
	},
	{
		// Last night's run of the daily "Stale SQLs" schedule.
		id: 'enr-auto-stale-1',
		type: 'crm',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail'],
		source: 'HubSpot',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(0.25),
		completedAt: daysAgo(0.24),
		providersChecked: 17,
		progress: 1,
		listId: 'crm-stale-sqls',
		name: 'Stale SQLs',
		automationId: 'crm-automation-stale-sqls',
		trigger: 'scheduled'
	},
	{
		// The same schedule's run from the day before.
		id: 'enr-auto-stale-2',
		type: 'crm',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail'],
		source: 'HubSpot',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(1.25),
		completedAt: daysAgo(1.24),
		providersChecked: 16,
		progress: 1,
		listId: 'crm-stale-sqls',
		name: 'Stale SQLs',
		automationId: 'crm-automation-stale-sqls',
		trigger: 'scheduled'
	},
	{
		// The "New MQLs" automation firing on freshly qualified contacts.
		id: 'enr-auto-mql-1',
		type: 'crm',
		status: 'completed',
		targets: ['workEmail'],
		source: 'HubSpot',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(0.55),
		completedAt: daysAgo(0.54),
		providersChecked: 11,
		progress: 1,
		listId: 'crm-new-mqls',
		name: 'New MQLs',
		automationId: 'crm-automation-new-mqls',
		trigger: 'automatic'
	},
	{
		// "API enrichment" — programmatic run from the customer's backend.
		id: 'enr-api-signups',
		type: 'contact-info',
		status: 'completed',
		targets: ['workEmail', 'mobileNumber'],
		source: 'API',
		createdBy: 'Sarah Chen',
		createdAt: daysAgo(2.3),
		completedAt: daysAgo(2.25),
		providersChecked: 19,
		progress: 1
	},
	{
		// "Zapier enrichment" — triggered by a form-submission zap.
		id: 'enr-zapier-inbound',
		type: 'contact-info',
		status: 'completed',
		targets: ['workEmail'],
		source: 'Zapier',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(6),
		completedAt: daysAgo(5.9),
		providersChecked: 14,
		progress: 1
	},
	{
		// "Make reverse lookup" — scenario resolving support emails.
		id: 'enr-make-support',
		type: 'reverse-lookup',
		status: 'completed',
		targets: ['workEmail', 'mobileNumber'],
		source: 'Make',
		createdBy: 'Camille Fontaine',
		createdAt: daysAgo(9),
		completedAt: daysAgo(8.9),
		providersChecked: 11,
		progress: 1
	},
	{
		// "n8n enrichment" — self-hosted workflow enriching trial users.
		id: 'enr-n8n-trials',
		type: 'contact-info',
		status: 'completed',
		targets: ['workEmail', 'personalEmail'],
		source: 'n8n',
		createdBy: 'Benjamin Douablin',
		createdAt: daysAgo(27),
		completedAt: daysAgo(26.8),
		providersChecked: 16,
		progress: 1
	},
	{
		// "MCP enrichment" — an AI agent enriching leads over MCP.
		id: 'enr-mcp-agent',
		type: 'contact-info',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail', 'personalEmail'],
		source: 'MCP',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(1.6),
		completedAt: daysAgo(1.55),
		providersChecked: 22,
		progress: 1
	},
	{
		// "Search enrichment" — prospects picked in Search and enriched there.
		id: 'enr-search-prospects',
		type: 'contact-info',
		status: 'completed',
		targets: ['mobileNumber', 'workEmail'],
		source: 'Search',
		createdBy: CURRENT_USER,
		createdAt: daysAgo(3.1),
		completedAt: daysAgo(3.05),
		providersChecked: 20,
		progress: 1
	}
];

const SEED_LISTS: Array<Omit<ContactList, 'updatedAt'>> = [
	{
		id: 'favorites',
		name: 'Favorites',
		icon: 'favorite',
		color: 'pink',
		createdByMe: true,
		type: 'people',
		owner: CURRENT_USER,
		createdAt: daysAgo(3)
	},
	{
		id: 'enzos-list',
		name: 'Enzo’s list',
		icon: 'folder',
		color: 'blue',
		createdByMe: true,
		type: 'people',
		owner: CURRENT_USER,
		createdAt: daysAgo(12)
	},
	{
		id: 'creative-collaborators',
		name: 'Creative Collaborators',
		icon: 'star',
		color: 'yellow',
		createdByMe: false,
		type: 'people',
		owner: 'Sarah Chen',
		createdAt: daysAgo(26)
	},
	{
		// The recruiting use case: the only list whose contacts carry
		// personal emails (candidates are reached outside work channels).
		id: 'engineering-candidates',
		name: 'Engineering Candidates',
		icon: 'engineering',
		color: 'brand',
		createdByMe: true,
		type: 'people',
		owner: CURRENT_USER,
		createdAt: daysAgo(45)
	},
	{
		id: 'tech-innovators-network',
		name: 'Tech Innovators Network',
		icon: 'phone',
		color: 'green',
		createdByMe: false,
		type: 'people',
		owner: 'Benjamin Douablin',
		createdAt: daysAgo(80)
	},
	{
		id: 'global-business-connect',
		name: 'Global Business Connect',
		icon: 'email',
		color: 'red',
		createdByMe: false,
		type: 'people',
		owner: 'Camille Fontaine',
		createdAt: daysAgo(170)
	},
	{
		id: 'saas-scaleups',
		name: 'SaaS Scale-ups',
		icon: 'cloud',
		color: 'blue',
		createdByMe: true,
		type: 'company',
		owner: CURRENT_USER,
		createdAt: daysAgo(5)
	},
	{
		id: 'ai-startups',
		name: 'AI Startups',
		icon: 'memory',
		color: 'brand',
		createdByMe: true,
		type: 'company',
		owner: CURRENT_USER,
		createdAt: daysAgo(20)
	},
	{
		id: 'fintech-targets',
		name: 'Fintech Targets',
		icon: 'account_balance',
		color: 'green',
		createdByMe: false,
		type: 'company',
		owner: 'Benjamin Douablin',
		createdAt: daysAgo(60)
	},
	{
		id: 'enterprise-accounts',
		name: 'Enterprise Accounts',
		icon: 'domain',
		color: 'teal',
		createdByMe: false,
		type: 'company',
		owner: 'Sarah Chen',
		createdAt: daysAgo(120)
	},
	{
		id: 'series-b-plus',
		name: 'Series B and beyond',
		icon: 'trending_up',
		color: 'orange',
		createdByMe: true,
		type: 'company',
		owner: CURRENT_USER,
		createdAt: daysAgo(200)
	}
];

/** First rows match the Figma design exactly. */
const DESIGNED_CONTACTS: Array<[name: string, company: string, phone: string]> = [
	['Benjamin Douablin', 'FullEnrich', '(415) 555-3782'],
	['Sophia Rodriguez', 'EcoInnovate', '(212) 555-6421'],
	['Liam Johnson', 'TechSavvy', '(305) 555-0198'],
	['Olivia Smith', 'HealthSphere', '(718) 555-1123'],
	['Noah Brown', 'MarketPulse', '(408) 555-2938'],
	['Emma Davis', 'DataStream', '(617) 555-7654'],
	['Ava Wilson', 'DesignHive', '(202) 555-4871'],
	['Mason Garcia', 'FinTech Solutions', '(804) 555-9321'],
	['Isabella Martinez', 'CreativeImpact', '(210) 555-4826'],
	['Lucas Anderson', 'SmartTech', '(415) 555-7390'],
	['Charlotte Thompson', 'GlobalReach', '(505) 555-1274'],
	['Ethan Taylor', 'NextGen Ventures', '(916) 555-0453'],
	['Amelia White', 'UrbanGrowth', '(303) 555-9912'],
	['James Harris', 'CloudSolutions', '(212) 555-6047'],
	['Harper Lee', 'VirtualVista', '(718) 555-2233'],
	['Alexander Clark', 'Innovative Minds', '(504) 555-1684'],
	['Sofia Lewis', 'WebArtistry', '(773) 555-3456']
];

const FIRST_NAMES = [
	'Aiden',
	'Bella',
	'Carter',
	'Delphine',
	'Elias',
	'Fiona',
	'Gabriel',
	'Hana',
	'Ines',
	'Jasper',
	'Kaia',
	'Leo',
	'Maya',
	'Nina',
	'Oscar',
	'Priya',
	'Quentin',
	'Rosa',
	'Samuel',
	'Tessa',
	'Ulysse',
	'Valentina',
	'Wesley',
	'Ximena',
	'Yann',
	'Zoe',
	'Amir',
	'Brooke',
	'Cyrus',
	'Daphne',
	'Emil',
	'Freya',
	'Hugo',
	'Iris',
	'Jonas',
	'Lena',
	'Marius',
	'Naomi',
	'Pablo',
	'Stella'
];

const LAST_NAMES = [
	'Almeida',
	'Baker',
	'Carvalho',
	'Dubois',
	'Eriksen',
	'Fischer',
	'Gonzalez',
	'Hoffmann',
	'Ivanov',
	'Jansen',
	'Kowalski',
	'Lambert',
	'Moreau',
	'Nakamura',
	'Olsen',
	'Petit',
	'Quinn',
	'Rossi',
	'Silva',
	'Tanaka',
	'Ueda',
	'Vidal',
	'Weber',
	'Xu',
	'Yamamoto',
	'Zimmermann',
	'Andersson',
	'Bianchi',
	'Costa',
	'Dupont',
	'Engel',
	'Fontaine',
	'Garnier',
	'Haas',
	'Ito',
	'Klein',
	'Lopes',
	'Meyer',
	'Novak',
	'Roux'
];

const COMPANIES = [
	'BrightLoop',
	'CloudNova',
	'DataForge',
	'EchoWorks',
	'FlowState',
	'GreenSpark',
	'HyperGrid',
	'InsightIQ',
	'Junction Labs',
	'KiteMetrics',
	'LaunchPad',
	'MetricWave',
	'NorthBeam',
	'OrbitSoft',
	'PulseTech',
	'QuantumLeaf',
	'RiverStone',
	'SignalPath',
	'TerraByte',
	'UpStream',
	'VectorShift',
	'WaveLength',
	'XenonLabs',
	'YieldWise',
	'ZenithHQ',
	'AtlasCore',
	'BlueFern',
	'CopperField',
	'DriftWood',
	'EmberGlow',
	'FrostByte',
	'GoldLeaf'
];

const CITIES = [
	'San Francisco, CA',
	'New York, NY',
	'Paris, France',
	'London, UK',
	'Berlin, Germany',
	'Austin, TX',
	'Toronto, Canada',
	'Amsterdam, Netherlands',
	'Lisbon, Portugal',
	'Barcelona, Spain',
	'Sydney, Australia',
	'Singapore',
	'Boston, MA',
	'Dublin, Ireland'
];

const JOB_TITLES = [
	'CEO',
	'CTO',
	'Head of Sales',
	'Account Executive',
	'Growth Marketer',
	'Product Manager',
	'Software Engineer',
	'Data Analyst',
	'Customer Success Manager',
	'Head of Marketing',
	'Sales Development Rep',
	'VP of Engineering',
	'Recruiter',
	'Operations Manager'
];

/** Titles for the recruiting list — its members are engineering candidates. */
const CANDIDATE_TITLES = [
	'Senior Software Engineer',
	'Staff Engineer',
	'Frontend Engineer',
	'Backend Engineer',
	'Full-Stack Developer',
	'DevOps Engineer',
	'Site Reliability Engineer',
	'Machine Learning Engineer',
	'Data Engineer',
	'Engineering Manager'
];

const INDUSTRIES = [
	'SaaS',
	'Fintech',
	'Healthtech',
	'E-commerce',
	'Cybersecurity',
	'Martech',
	'Edtech',
	'AI & Machine Learning',
	'Logistics',
	'Real Estate',
	'Media',
	'Climate Tech'
];

const HEADCOUNTS = ['1-10', '11-50', '51-200', '201-500', '501-1,000', '1,000+'];

const FUNDING_STAGES = [
	'Bootstrapped',
	'Pre-seed',
	'Seed',
	'Series A',
	'Series B',
	'Series C',
	'Public'
];

/** Deterministic PRNG so mock data is identical on server and client. */
export function mulberry32(seed: number) {
	return () => {
		seed |= 0;
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Stable hash so a given company always gets the same attributes. */
export function hashString(value: string): number {
	let hash = 0;
	for (let i = 0; i < value.length; i++) {
		hash = (Math.imul(hash, 31) + value.charCodeAt(i)) | 0;
	}
	return Math.abs(hash);
}

function companyAttributes(company: string) {
	const hash = hashString(company);
	return {
		companyHeadcount: HEADCOUNTS[hash % HEADCOUNTS.length],
		companyLocation: CITIES[(hash >> 3) % CITIES.length],
		companyIndustry: INDUSTRIES[(hash >> 6) % INDUSTRIES.length],
		companyFunding: FUNDING_STAGES[(hash >> 9) % FUNDING_STAGES.length]
	};
}

function slugify(name: string): string {
	return name
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/**
 * Favicon-service logo for a company, matching the Search page rendering.
 * Accepts a domain directly, or derives one from a company name using the
 * same slug convention as the seeded company websites.
 */
export function companyLogoUrl(nameOrDomain: string): string {
	const domain = nameOrDomain.includes('.') ? nameOrDomain : `${slugify(nameOrDomain)}.com`;
	return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
}

/** Overlapping memberships, sized to feel realistic (~500 contacts total). */
function membershipsFor(index: number): string[] {
	// Candidates are recruiting prospects, not sales leads: they belong to
	// the recruiting list only, keeping personal emails exclusive to it.
	if (index % 4 === 1) return ['engineering-candidates'];
	const ids: string[] = [];
	if (index % 4 === 0) ids.push('favorites');
	if (index % 2 === 1) ids.push('enzos-list');
	if (index % 5 === 2) ids.push('creative-collaborators');
	if (index % 5 === 3) ids.push('tech-innovators-network');
	if (index % 3 === 2) ids.push('global-business-connect');
	return ids;
}

/**
 * Company list memberships are keyed on the company (not the contact), so
 * every contact at the same company belongs to the same company lists.
 */
function companyMembershipsFor(company: string): string[] {
	const hash = hashString(company);
	const ids: string[] = [];
	if (hash % 3 === 0) ids.push('saas-scaleups');
	if (hash % 5 === 1) ids.push('ai-startups');
	if (hash % 4 === 2) ids.push('fintech-targets');
	if (hash % 5 === 3) ids.push('enterprise-accounts');
	if (hash % 3 === 1) ids.push('series-b-plus');
	return ids;
}

/**
 * Jobs carry the list they were started in (`listId`), but their people are
 * only related through membership, so seeding correlates some jobs with the
 * lists whose members they ran on (covering a subset — some members were
 * added after the run), plus index rules for runs that cut across lists.
 */
function enrichmentMembershipsFor(index: number, listIds: string[]): string[] {
	// Candidates only ever go through the personal email run, so no other
	// job can fill their fields (and no other job reaches them).
	if (listIds.includes('engineering-candidates')) {
		return index % 5 === 2 ? [] : ['enr-candidates-personal'];
	}
	// Conference contacts are a fresh CSV upload whose only run failed, so
	// no other job may fill their fields — the failed job's view must show
	// exactly what a failure leaves behind: nothing.
	if (index % 9 === 5) return ['enr-conference-phones'];
	const ids: string[] = [];
	// Exactly one contact went through the single-lead run.
	if (index === 2) ids.push('enr-single-lead');
	if (listIds.includes('favorites') && index % 5 !== 4) ids.push('enr-favorites-full');
	if (listIds.includes('enzos-list') && index % 3 !== 0) ids.push('enr-q3-outbound');
	if (index % 7 === 3) ids.push('enr-webinar-emails');
	// CRM runs' members are CRM contacts, not leads — see crmEnrichmentMembershipsFor.
	if (index % 8 === 1) ids.push('enr-api-signups');
	if (index % 10 === 6) ids.push('enr-zapier-inbound');
	if (index % 13 === 4) ids.push('enr-make-support');
	if (index % 12 === 9) ids.push('enr-n8n-trials');
	if (index % 15 === 11) ids.push('enr-mcp-agent');
	if (index % 14 === 8) ids.push('enr-search-prospects');
	return ids;
}

/** Realistic hit rates: phones are hardest, personal emails are rare. */
const HIT_RATES: Record<EnrichmentTarget, number> = {
	mobileNumber: 0.87,
	workEmail: 0.72,
	personalEmail: 0.4
};

const PERSONAL_EMAIL_DOMAINS = ['gmail.com', 'gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com'];

function workEmailFor(contact: Pick<Contact, 'name' | 'company'>): string {
	return `${slugify(contact.name).replaceAll('-', '.')}@${slugify(contact.company)}.com`;
}

function personalEmailFor(contact: Pick<Contact, 'name'>): string {
	const hash = hashString(contact.name);
	const domain = PERSONAL_EMAIL_DOMAINS[hash % PERSONAL_EMAIL_DOMAINS.length];
	return `${slugify(contact.name).replaceAll('-', '.')}${(hash % 90) + 10}@${domain}`;
}

/**
 * Runtime state of a live simulated run: when each contact will finish, and
 * which ones already had their outcome applied. `processed` is reactive so
 * views tracking a contact's completion update the moment it lands.
 */
interface LiveRun {
	finishAt: Map<string, number>;
	processed: SvelteSet<string>;
}

const liveRuns = new Map<string, LiveRun>();

/** Whether a job has reached this contact yet (partial for running jobs). */
export function jobProcessed(job: EnrichmentJob, contactId: string): boolean {
	if (job.status === 'failed') return false;
	if (job.status === 'completed') return true;
	// Live runs track per-contact completion; jobs left 'in-progress' without
	// a run (e.g. after a reload) fall back to a progress-based spread.
	const run = liveRuns.get(job.id);
	if (run) return run.processed.has(contactId);
	return hashString(`${job.id}|${contactId}`) % 100 < job.progress * 100;
}

/**
 * Deterministic per-contact hit roll, shared across jobs so two jobs
 * targeting the same field agree on the outcome.
 */
function fieldHit(contactId: string, field: EnrichmentTarget): boolean {
	return (hashString(`${contactId}|${field}`) % 1000) / 1000 < HIT_RATES[field];
}

/** Whether a given job found a given field for a given contact. */
export function jobFoundField(
	job: EnrichmentJob,
	contact: Contact,
	field: EnrichmentTarget
): boolean {
	if (!job.targets.includes(field)) return false;
	if (!jobProcessed(job, contact.id)) return false;
	// Reverse lookups take emails as input, so the email is a given.
	if (job.type === 'reverse-lookup' && field === 'workEmail') return true;
	return fieldHit(contact.id, field);
}

const ENRICHMENT_TARGETS: EnrichmentTarget[] = ['mobileNumber', 'workEmail', 'personalEmail'];

/**
 * Writes enrichment outcomes into the contacts. Every value in the data is
 * an enrichment result — never a manual entry: emails are filled on hits,
 * and the seeded phone either becomes the found number or goes away.
 */
function applyEnrichmentResults(contacts: Contact[], jobs: EnrichmentJob[]) {
	const jobById = new Map(jobs.map((job) => [job.id, job]));
	for (const contact of contacts) {
		const memberJobs = contact.enrichmentIds
			.map((id) => jobById.get(id))
			.filter((job) => job !== undefined);
		for (const field of ENRICHMENT_TARGETS) {
			const found = memberJobs.some((job) => jobFoundField(job, contact, field));
			if (field === 'mobileNumber') {
				if (!found) contact.mobileNumber = '';
			} else if (found) {
				contact[field] = field === 'workEmail' ? workEmailFor(contact) : personalEmailFor(contact);
			}
		}
	}
}

function generateContacts(total: number): Contact[] {
	const random = mulberry32(20260727);
	const contacts: Contact[] = [];
	const usedNames = new Set<string>();

	for (let i = 0; i < total; i++) {
		let name: string;
		let company: string;
		let phone: string;

		if (i < DESIGNED_CONTACTS.length) {
			[name, company, phone] = DESIGNED_CONTACTS[i];
		} else {
			do {
				name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
			} while (usedNames.has(name));
			company = COMPANIES[Math.floor(random() * COMPANIES.length)];
			const area = 201 + Math.floor(random() * 700);
			phone = `(${area}) 555-${String(1000 + Math.floor(random() * 9000))}`;
		}
		usedNames.add(name);

		const listIds = [...membershipsFor(i), ...companyMembershipsFor(company)];
		const titles = listIds.includes('engineering-candidates') ? CANDIDATE_TITLES : JOB_TITLES;
		contacts.push({
			id: `contact-${i}`,
			name,
			company,
			socialUrl: `linkedin.com/in/${slugify(name)}/`,
			mobileNumber: phone,
			workEmail: '',
			personalEmail: '',
			location: CITIES[Math.floor(random() * CITIES.length)],
			jobTitle: titles[Math.floor(random() * titles.length)],
			...companyAttributes(company),
			listIds,
			enrichmentIds: enrichmentMembershipsFor(i, listIds)
		});
	}

	return contacts;
}

/** One company per unique contact company, sharing the same derived attributes. */
function generateCompanies(contacts: Contact[]): Company[] {
	const names = [...new Set(contacts.map((contact) => contact.company))];
	return names.map((name) => {
		const attributes = companyAttributes(name);
		const slug = slugify(name);
		return {
			id: `company-${slug}`,
			name,
			website: `${slug}.com`,
			socialUrl: `linkedin.com/company/${slug}/`,
			headcount: attributes.companyHeadcount,
			location: attributes.companyLocation,
			industry: attributes.companyIndustry,
			funding: attributes.companyFunding,
			listIds: companyMembershipsFor(name)
		};
	});
}

// --- CRM (HubSpot) seeding --------------------------------------------------

/**
 * HubSpot lists mirrored into the CRM section's sidebar. HubSpot lists have
 * no icons or colors — they all get the plain grey folder.
 */
const CRM_SEED_LISTS: Array<Omit<ContactList, 'updatedAt'>> = [
	{
		id: 'crm-stale-sqls',
		name: 'Stale SQLs',
		icon: 'folder',
		color: 'grey',
		createdByMe: true,
		type: 'people',
		owner: CURRENT_USER,
		createdAt: daysAgo(40)
	},
	{
		id: 'crm-new-mqls',
		name: 'New MQLs',
		icon: 'folder',
		color: 'grey',
		createdByMe: true,
		type: 'people',
		owner: CURRENT_USER,
		createdAt: daysAgo(18)
	},
	{
		id: 'crm-missing-mobile',
		name: 'Missing mobile number',
		icon: 'folder',
		color: 'grey',
		createdByMe: false,
		type: 'people',
		owner: 'Benjamin Douablin',
		createdAt: daysAgo(9)
	},
	{
		id: 'crm-webinar-june',
		name: 'Webinar attendees — June',
		icon: 'folder',
		color: 'grey',
		createdByMe: false,
		type: 'people',
		owner: 'Camille Fontaine',
		createdAt: daysAgo(55)
	},
	{
		id: 'crm-target-accounts',
		name: 'Target accounts',
		icon: 'folder',
		color: 'grey',
		createdByMe: true,
		type: 'company',
		owner: CURRENT_USER,
		createdAt: daysAgo(30)
	},
	{
		id: 'crm-tier-1-accounts',
		name: 'Tier 1 accounts',
		icon: 'folder',
		color: 'grey',
		createdByMe: false,
		type: 'company',
		owner: 'Benjamin Douablin',
		createdAt: daysAgo(75)
	}
];

/**
 * Which seeded CRM enrichment runs each CRM contact went through — correlated
 * with the HubSpot lists the runs were started on (a subset, since lists keep
 * moving after a run).
 */
function crmEnrichmentMembershipsFor(index: number, listIds: string[]): string[] {
	const ids: string[] = [];
	if (listIds.includes('crm-stale-sqls')) {
		if (index % 3 !== 0) ids.push('enr-auto-stale-1');
		if (index % 2 === 0) ids.push('enr-auto-stale-2');
	}
	if (listIds.includes('crm-new-mqls') && index % 4 !== 2) ids.push('enr-auto-mql-1');
	if (index % 11 === 7) ids.push('enr-hubspot-crm');
	return ids;
}

/**
 * (Re)builds the mirrored HubSpot data. Unlike leads — where every value is
 * an enrichment result — CRM records carry patchy native data (whatever reps
 * typed into HubSpot), topped up with the outcomes of the seeded CRM runs.
 */
function seedCrm(enrichments: EnrichmentJob[]) {
	const random = mulberry32(20260806);
	const usedNames = new Set<string>();
	const contacts: Contact[] = [];

	for (let i = 0; i < 180; i++) {
		let name: string;
		do {
			name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
		} while (usedNames.has(name));
		usedNames.add(name);
		const company = COMPANIES[Math.floor(random() * COMPANIES.length)];

		const listIds: string[] = [];
		if (i % 6 === 1) listIds.push('crm-stale-sqls');
		if (i % 7 === 3) listIds.push('crm-new-mqls');
		if (i % 9 === 4) listIds.push('crm-webinar-june');

		// Native CRM data quality: some mobiles, more work emails.
		const hasMobile = random() < 0.35;
		const hasWorkEmail = random() < 0.6;
		if (!hasMobile) listIds.push('crm-missing-mobile');

		const area = 201 + Math.floor(random() * 700);
		const contact: Contact = {
			id: `crm-${i}`,
			name,
			company,
			socialUrl: `linkedin.com/in/${slugify(name)}/`,
			mobileNumber: hasMobile ? `(${area}) 555-${String(1000 + Math.floor(random() * 9000))}` : '',
			workEmail: '',
			personalEmail: '',
			location: CITIES[Math.floor(random() * CITIES.length)],
			jobTitle: JOB_TITLES[Math.floor(random() * JOB_TITLES.length)],
			...companyAttributes(company),
			listIds,
			enrichmentIds: enrichments.length > 0 ? crmEnrichmentMembershipsFor(i, listIds) : []
		};
		if (hasWorkEmail) contact.workEmail = workEmailFor(contact);
		contacts.push(contact);
	}

	// Top native values up with the seeded runs' outcomes — fill blanks only,
	// using the same deterministic rolls the stats read.
	const jobById = new Map(enrichments.map((job) => [job.id, job]));
	for (const contact of contacts) {
		for (const jobId of contact.enrichmentIds) {
			const job = jobById.get(jobId);
			if (job) applyJobOutcome(job, contact);
		}
	}

	// HubSpot companies ("accounts") — one per unique contact company, with
	// memberships in the seeded account lists.
	const companyNames = [...new Set(contacts.map((contact) => contact.company))];
	const companies: Company[] = companyNames.map((name) => {
		const attributes = companyAttributes(name);
		const slug = slugify(name);
		const hash = hashString(name);
		const listIds: string[] = [];
		if (hash % 3 === 0) listIds.push('crm-target-accounts');
		if (hash % 4 === 1) listIds.push('crm-tier-1-accounts');
		return {
			id: `crm-company-${slug}`,
			name,
			website: `${slug}.com`,
			socialUrl: `linkedin.com/company/${slug}/`,
			headcount: attributes.companyHeadcount,
			location: attributes.companyLocation,
			industry: attributes.companyIndustry,
			funding: attributes.companyFunding,
			listIds
		};
	});

	crmDb.lists = CRM_SEED_LISTS.map((list) => ({ ...list, updatedAt: list.createdAt }));
	crmDb.contacts = contacts;
	crmDb.companies = companies;
	// A fresh workspace (no enrichment history) hasn't set up any rules yet.
	crmDb.automations =
		enrichments.length > 0
			? SEED_CRM_AUTOMATIONS.map((automation) => ({
					...automation,
					criteria: automation.criteria.map((criterion) => ({ ...criterion })),
					targets: [...automation.targets],
					schedule: automation.schedule && { ...automation.schedule }
				}))
			: [];
}

export type DataMode = 'mock' | 'scratch';

/**
 * How the current session was started from the home page. Stays null until
 * the user picks a mode there — deep links without a session are sent back
 * to the home page by the root layout.
 */
export const session = $state({ mode: null as DataMode | null });

export const db = $state({
	lists: [] as ContactList[],
	contacts: [] as Contact[],
	companies: [] as Company[],
	enrichments: [] as EnrichmentJob[]
});

/**
 * The connected HubSpot's data, mirrored as regular contacts and lists so the
 * CRM section renders through the same components as Leads. Kept in its own
 * store: CRM records never mix with workspace leads. Enrichment jobs on CRM
 * contacts still live in {@link db}.enrichments (type 'crm'), so they show in
 * the global enrichment history.
 */
export const crmDb = $state({
	lists: [] as ContactList[],
	contacts: [] as Contact[],
	companies: [] as Company[],
	/** Scheduled and automatic enrichment rules — their runs land in {@link db}.enrichments. */
	automations: [] as CrmAutomation[]
});

/**
 * (Re)initializes the in-memory database for a session. Mock data is cloned
 * from the seeds on every call, so coming back to the home page and starting
 * over always yields a pristine dataset.
 */
export function startSession(mode: DataMode) {
	session.mode = mode;

	if (mode === 'scratch') {
		db.lists = [];
		db.contacts = [];
		db.companies = [];
		db.enrichments = [];
		// The CRM is an external system: a fresh FullEnrich workspace still
		// sees its HubSpot data — just without any enrichment history.
		seedCrm([]);
		return;
	}

	const enrichments = INITIAL_ENRICHMENTS.map((job) => ({ ...job, targets: [...job.targets] }));
	const contacts = generateContacts(500);
	applyEnrichmentResults(contacts, enrichments);
	db.lists = SEED_LISTS.map((list) => ({ ...list, updatedAt: list.createdAt }));
	db.contacts = contacts;
	db.companies = generateCompanies(contacts);
	db.enrichments = enrichments;
	seedCrm(enrichments);
}

/** Prototype version prefix (e.g. "/v2") derived from the current URL. */
function versionPrefix(): string {
	const match = /^\/(v\d+)(?:\/|$)/.exec(page.url.pathname);
	return match ? `/${match[1]}` : '/v1';
}

/** Root URL of a leads section, within the version currently being viewed. */
export function basePath(type: ListType): string {
	return `${versionPrefix()}/leads/${type === 'company' ? 'companies' : 'people'}`;
}

/** Canonical URL of a list, based on its type. */
export function listPath(list: ContactList): string {
	return `${basePath(list.type)}/${list.id}`;
}

/** Root URL of a CRM section, within the version currently being viewed. */
export function crmBasePath(type: ListType): string {
	return `${versionPrefix()}/crm/${type === 'company' ? 'companies' : 'contacts'}`;
}

/** Canonical URL of a mirrored HubSpot list. */
export function crmListPath(list: ContactList): string {
	return `${crmBasePath(list.type)}/${list.id}`;
}

/**
 * Leads URL showing a job's people (via the ?job= filter) — scoped to the
 * job's list only while the list still holds every person from the job.
 * Membership drifts as people move between lists (or the list is deleted),
 * and the view must never hide part of the job: the all-people view always
 * shows the complete job, so it's the fallback. The job's `listId` itself is
 * provenance ("started in") and intentionally never updated.
 */
export function jobLeadsPath(job: EnrichmentJob): string {
	// CRM jobs ran on mirrored HubSpot contacts — their people live in the
	// CRM section, not under Leads.
	if (job.type === 'crm') {
		const list = crmDb.lists.find((candidate) => candidate.id === job.listId);
		const target =
			list && contactsInEnrichment(job.id).every((contact) => contact.listIds.includes(list.id))
				? crmListPath(list)
				: crmBasePath('people');
		return `${target}?job=${job.id}`;
	}
	const list = db.lists.find((candidate) => candidate.id === job.listId);
	const target =
		list && contactsInEnrichment(job.id).every((contact) => contact.listIds.includes(list.id))
			? listPath(list)
			: basePath('people');
	return `${target}?job=${job.id}`;
}

export function contactsInList(listId: string): Contact[] {
	return db.contacts.filter((contact) => contact.listIds.includes(listId));
}

/**
 * A job's members, wherever they live — leads for regular jobs, mirrored CRM
 * contacts for CRM jobs. Job pages, stats and retries all go through here, so
 * they work the same for both kinds.
 */
export function contactsInEnrichment(jobId: string): Contact[] {
	return [...db.contacts, ...crmDb.contacts].filter((contact) =>
		contact.enrichmentIds.includes(jobId)
	);
}

export type EmailStatus = 'valid' | 'catch-all' | 'invalid';

/**
 * Deterministic verification status for one of a contact's email fields —
 * null when that field is empty.
 */
export function emailStatus(
	contact: Contact,
	field: 'workEmail' | 'personalEmail'
): EmailStatus | null {
	if (!contact[field]) return null;
	const roll = hashString(`${contact.id}|${field}|status`) % 100;
	if (roll < 76) return 'valid';
	if (roll < 91) return 'catch-all';
	return 'invalid';
}

/** The lead a Search person was saved as, if any. */
export function leadForSearchPerson(searchPersonId: string): Contact | undefined {
	return db.contacts.find((contact) => contact.searchPersonId === searchPersonId);
}

/** Whether any running job is still working on this contact. */
export function contactPending(contact: Contact): boolean {
	return db.enrichments.some(
		(job) =>
			job.status === 'in-progress' &&
			contact.enrichmentIds.includes(job.id) &&
			!jobProcessed(job, contact.id)
	);
}

/**
 * Whether the field is the job's reverse-lookup input. The input email sits
 * in `targets` because it is "found" by definition — but the job never
 * actually searches for it, so it is attempted instantly and never pending.
 */
function isReverseLookupInput(job: EnrichmentJob, field: EnrichmentTarget): boolean {
	return job.type === 'reverse-lookup' && field === 'workEmail';
}

/** Whether a running job is still trying to find this field for this contact. */
export function fieldPending(contact: Contact, field: EnrichmentTarget): boolean {
	return db.enrichments.some(
		(job) =>
			job.status === 'in-progress' &&
			job.targets.includes(field) &&
			!isReverseLookupInput(job, field) &&
			contact.enrichmentIds.includes(job.id) &&
			!jobProcessed(job, contact.id)
	);
}

/** Whether any enrichment job has tried to find this field for this contact. */
export function fieldAttempted(contact: Contact, field: EnrichmentTarget): boolean {
	return db.enrichments.some(
		(job) =>
			contact.enrichmentIds.includes(job.id) &&
			job.targets.includes(field) &&
			(jobProcessed(job, contact.id) || isReverseLookupInput(job, field))
	);
}

export type PhoneStatus = 'mobile' | 'landline';

/**
 * Deterministic line type for a contact's phone number —
 * null when no number was found.
 */
export function phoneStatus(contact: Contact): PhoneStatus | null {
	if (!contact.mobileNumber) return null;
	return hashString(`${contact.id}|phone|status`) % 100 < 85 ? 'mobile' : 'landline';
}

/** A value's verification result, across emails and phones. */
export type FieldStatus = EmailStatus | PhoneStatus;

export interface FieldValue {
	value: string;
	status: FieldStatus;
}

// Best-to-worst, per field family.
const EMAIL_SEVERITY: EmailStatus[] = ['valid', 'catch-all', 'invalid'];
const PHONE_SEVERITY: PhoneStatus[] = ['mobile', 'landline'];

/**
 * Every value the waterfall returned for a field, primary first. Alternates
 * are deterministic and never better than the primary — the waterfall would
 * have promoted them otherwise.
 */
export function fieldValues(contact: Contact, field: EnrichmentTarget): FieldValue[] {
	if (!contact[field]) return [];
	const status = field === 'mobileNumber' ? phoneStatus(contact)! : emailStatus(contact, field)!;
	const values: FieldValue[] = [{ value: contact[field], status }];
	const roll = hashString(`${contact.id}|${field}|alternates`) % 100;
	let extras = 0;
	if (roll < 12) extras = 2;
	else if (roll < 38) extras = 1;
	const severities: FieldStatus[] = field === 'mobileNumber' ? PHONE_SEVERITY : EMAIL_SEVERITY;
	const worst = severities.indexOf(status);
	for (let i = 0; i < extras; i++) {
		const statusRoll = hashString(`${contact.id}|${field}|alt|${i}`);
		values.push({
			value: alternateFieldValue(contact, field, i),
			status: severities[worst + (statusRoll % (severities.length - worst))]
		});
	}
	return values;
}

function alternateFieldValue(contact: Contact, field: EnrichmentTarget, index: number): string {
	if (field === 'mobileNumber') {
		const hash = hashString(`${contact.name}|phone-alt|${index}`);
		return `(${201 + (hash % 700)}) 555-${String(1000 + (hash % 9000))}`;
	}
	const [first = 'contact', last = ''] = slugify(contact.name).split('-');
	if (field === 'workEmail') {
		const domain = slugify(contact.company);
		return index === 0 ? `${first.charAt(0)}${last}@${domain}.com` : `${first}@${domain}.com`;
	}
	const hash = hashString(`${contact.name}|personal-alt|${index}`);
	const domain = PERSONAL_EMAIL_DOMAINS[hash % PERSONAL_EMAIL_DOMAINS.length];
	return `${first}${(hash % 90) + 10}@${domain}`;
}

export interface EnrichmentStats {
	/** Contacts submitted to the job. */
	total: number;
	/** Contacts the job has run through so far (equals total once completed). */
	processed: number;
	phoneFound: number;
	workEmailFound: number;
	personalEmailFound: number;
	/** Processed contacts with at least one targeted field found. */
	withResults: number;
	creditsSpent: number;
	/** Fraction of processed contacts with at least one targeted field found. */
	successRate: number;
}

/** 1 credit per email, 10 per phone number. */
const CREDITS_PER_PHONE = 10;
const CREDITS_PER_EMAIL = 1;

/**
 * Analytics derived from the same deterministic rolls that filled the data,
 * so the numbers always match what the table shows. Pass `members` to scope
 * the stats to a subset of the job's people (e.g. those in the open list).
 */
export function enrichmentStats(
	job: EnrichmentJob,
	members: Contact[] = contactsInEnrichment(job.id)
): EnrichmentStats {
	const processed = members.filter((contact) => jobProcessed(job, contact.id));
	let phoneFound = 0;
	let workEmailFound = 0;
	let personalEmailFound = 0;
	let anyFound = 0;
	for (const contact of processed) {
		const phone = jobFoundField(job, contact, 'mobileNumber');
		const work = jobFoundField(job, contact, 'workEmail');
		const personal = jobFoundField(job, contact, 'personalEmail');
		if (phone) phoneFound++;
		if (work) workEmailFound++;
		if (personal) personalEmailFound++;
		if (phone || work || personal) anyFound++;
	}
	return {
		total: members.length,
		processed: processed.length,
		phoneFound,
		workEmailFound,
		personalEmailFound,
		withResults: anyFound,
		creditsSpent:
			phoneFound * CREDITS_PER_PHONE + (workEmailFound + personalEmailFound) * CREDITS_PER_EMAIL,
		successRate: processed.length === 0 ? 0 : anyFound / processed.length
	};
}

export function createList(
	type: ListType = 'people',
	init?: Partial<Pick<ContactList, 'name' | 'icon' | 'color'>>,
	/** Store the list belongs to — leads by default, or the CRM mirror. */
	lists: ContactList[] = db.lists
): ContactList {
	const list: ContactList = {
		id: `list-${Date.now().toString(36)}`,
		name: init?.name?.trim() || 'Untitled list',
		icon: init?.icon ?? 'folder',
		color: init?.color ?? 'grey',
		createdByMe: true,
		type,
		owner: CURRENT_USER,
		createdAt: new Date().toISOString(),
		updatedAt: new Date().toISOString()
	};
	lists.push(list);
	return list;
}

/** Marks a list as just modified so it moves to the top of the sidebar. */
export function touchList(list: ContactList) {
	list.updatedAt = new Date().toISOString();
}

/** A list by id, wherever it lives — the leads store or the CRM mirror. */
function findList(listId: string): ContactList | undefined {
	return (
		db.lists.find((candidate) => candidate.id === listId) ??
		crmDb.lists.find((candidate) => candidate.id === listId)
	);
}

/** Adds a record to a list (deduped) and bumps the list's updated date. */
export function addToList(member: Contact | Company, listId: string) {
	if (member.listIds.includes(listId)) return;
	member.listIds.push(listId);
	const list = findList(listId);
	if (list) touchList(list);
}

/** Removes a record from a list and bumps the list's updated date. */
export function removeFromList(member: Contact | Company, listId: string) {
	const index = member.listIds.indexOf(listId);
	if (index === -1) return;
	member.listIds.splice(index, 1);
	const list = findList(listId);
	if (list) touchList(list);
}

// Date.now alone collides when creating many records in the same
// millisecond (bulk saves), so a counter keeps ids unique.
let idSeq = 0;
function uniqueId(prefix: string): string {
	return `${prefix}-${Date.now().toString(36)}-${(idSeq++).toString(36)}`;
}

/** Everything needed to save someone as a lead, minus the enrichable fields. */
export type LeadInput = Pick<
	Contact,
	| 'name'
	| 'company'
	| 'socialUrl'
	| 'location'
	| 'jobTitle'
	| 'companyHeadcount'
	| 'companyLocation'
	| 'companyIndustry'
	| 'companyFunding'
	| 'searchPersonId'
>;

/** Everything needed to save a company from Search. */
export type CompanyLeadInput = Pick<
	Company,
	| 'name'
	| 'website'
	| 'socialUrl'
	| 'headcount'
	| 'location'
	| 'industry'
	| 'funding'
	| 'searchCompanyId'
>;

/**
 * Saves a search person as a lead, reusing an existing contact with the
 * same search identity or name.
 */
export function saveLead(lead: LeadInput): Contact {
	let contact = db.contacts.find(
		(candidate) =>
			(lead.searchPersonId !== undefined && candidate.searchPersonId === lead.searchPersonId) ||
			candidate.name === lead.name
	);
	if (!contact) {
		contact = {
			...lead,
			id: uniqueId('contact'),
			mobileNumber: '',
			workEmail: '',
			personalEmail: '',
			listIds: [],
			enrichmentIds: []
		};
		db.contacts.push(contact);
	}
	contact.searchPersonId ??= lead.searchPersonId;
	return contact;
}

/**
 * Saves a search company as a workspace company, reusing an existing record
 * with the same search identity or name.
 */
export function saveCompanyLead(input: CompanyLeadInput): Company {
	let company = db.companies.find(
		(candidate) =>
			(input.searchCompanyId !== undefined &&
				candidate.searchCompanyId === input.searchCompanyId) ||
			candidate.name === input.name
	);
	if (!company) {
		company = { ...input, id: uniqueId('company'), listIds: [] };
		db.companies.push(company);
	}
	company.searchCompanyId ??= input.searchCompanyId;
	return company;
}

/** One running job covering a batch of contacts, enriched in parallel. */
function startJob(
	type: EnrichmentType,
	contacts: Contact[],
	targets: EnrichmentTarget[],
	source: string,
	listId?: string,
	extras?: Pick<EnrichmentJob, 'name' | 'automationId' | 'trigger'>
): EnrichmentJob {
	const id = uniqueId('enr');
	// $state so the ticker's writes (progress, status) are reactive. Pushing
	// a plain object would store a proxy in the db while the simulation kept
	// mutating the raw object — invisibly to the UI.
	const job: EnrichmentJob = $state({
		id,
		type,
		status: 'in-progress',
		targets,
		source,
		createdBy: CURRENT_USER,
		createdAt: new Date().toISOString(),
		providersChecked: 15 + (hashString(id) % 10),
		progress: 0,
		listId,
		...extras
	});
	db.enrichments.push(job);
	for (const contact of contacts) {
		contact.enrichmentIds.push(job.id);
		if (listId) addToList(contact, listId);
	}

	simulateJobRun(job);
	return job;
}

/**
 * Starts a contact-info enrichment on existing leads: one running job
 * covering the whole batch, with each contact's results landing on its own
 * 10–30s clock. The contacts also join the target list when one is given.
 */
export function startContactsEnrichment(
	contacts: Contact[],
	targets: EnrichmentTarget[],
	source: string,
	listId?: string
): EnrichmentJob {
	return startJob('contact-info', contacts, targets, source, listId);
}

/**
 * Starts a CRM enrichment run on leads materialized from CRM records — a
 * one-shot enrichment of a HubSpot list, named after it.
 */
export function startCrmEnrichmentJob(
	contacts: Contact[],
	targets: EnrichmentTarget[],
	options?: { listId?: string; name?: string }
): EnrichmentJob {
	return startJob('crm', contacts, targets, 'HubSpot', options?.listId, {
		name: options?.name
	});
}

// --- CRM criteria & automations ---------------------------------------------

/**
 * HubSpot-ish properties the CRM criteria builder filters on. Properties
 * with options render a value select ('is' / 'is not'); the others are
 * free text ('contains' / 'is' / 'is not').
 */
export const CRM_PROPERTIES: Array<{ key: string; label: string; options?: string[] }> = [
	{
		key: 'lifecycle-stage',
		label: 'Lifecycle stage',
		options: ['Lead', 'MQL', 'SQL', 'Opportunity', 'Customer']
	},
	{
		key: 'lead-status',
		label: 'Lead status',
		options: ['New', 'Open', 'In progress', 'Connected', 'Unqualified']
	},
	{ key: 'job-title', label: 'Job title' },
	{ key: 'city', label: 'City' },
	{ key: 'industry', label: 'Industry' }
];

export type CrmOperator = 'is' | 'is-not' | 'contains';

/** One condition of a CRM enrichment's audience ("Lifecycle stage is MQL"). */
export interface CrmCriterion {
	id: string;
	property: string;
	operator: CrmOperator;
	value: string;
}

export function newCrmCriterion(): CrmCriterion {
	return { id: uniqueId('crit'), property: 'lifecycle-stage', operator: 'is', value: '' };
}

/**
 * One AND-group of the criteria builder: a contact is in the audience when
 * it matches every condition of at least one group (groups OR together).
 */
export interface CrmCriteriaGroup {
	id: string;
	conditions: CrmCriterion[];
}

export function newCrmCriteriaGroup(): CrmCriteriaGroup {
	return { id: uniqueId('crit-group'), conditions: [newCrmCriterion()] };
}

/**
 * A CRM contact's value for a criteria property. Lifecycle stage and lead
 * status don't exist on the mirrored records — they're derived from a
 * stable hash, so every contact gets consistent, filterable values.
 */
export function crmPropertyValue(contact: Contact, property: string): string {
	if (property === 'job-title') return contact.jobTitle;
	if (property === 'city') return contact.location;
	if (property === 'industry') return contact.companyIndustry;
	const options = CRM_PROPERTIES.find((candidate) => candidate.key === property)?.options;
	if (!options) return '';
	return options[hashString(contact.id + property) % options.length];
}

function matchesCrmCriterion(contact: Contact, criterion: CrmCriterion): boolean {
	// Rows still being filled in don't narrow anything.
	if (!criterion.value) return true;
	const value = crmPropertyValue(contact, criterion.property).toLowerCase();
	const wanted = criterion.value.toLowerCase();
	if (criterion.operator === 'is') return value === wanted;
	if (criterion.operator === 'is-not') return value !== wanted;
	return value.includes(wanted);
}

/** The mirrored HubSpot contacts currently matching a set of criteria. */
export function crmContactsMatching(criteria: CrmCriteriaGroup[]): Contact[] {
	// Groups still being filled in don't widen the audience; a builder with
	// no valued condition anywhere matches everyone.
	const active = criteria.filter((group) => group.conditions.some((condition) => condition.value));
	if (active.length === 0) return [...crmDb.contacts];
	return crmDb.contacts.filter((contact) =>
		active.some((group) =>
			group.conditions.every((criterion) => matchesCrmCriterion(contact, criterion))
		)
	);
}

/**
 * "Lifecycle stage is MQL · Job title contains Sales, or Lifecycle stage is
 * SQL" — default run names ("·" joins a group's conditions, "or" the groups).
 */
export function crmCriteriaSummary(criteria: CrmCriteriaGroup[]): string {
	const groups = criteria
		.map((group) =>
			group.conditions
				.filter((criterion) => criterion.value)
				.map((criterion) => {
					const label =
						CRM_PROPERTIES.find((property) => property.key === criterion.property)?.label ??
						criterion.property;
					const operator = criterion.operator === 'is-not' ? 'is not' : criterion.operator;
					return `${label} ${operator} ${criterion.value}`;
				})
				.join(' · ')
		)
		.filter(Boolean);
	return groups.join(', or ') || 'All CRM contacts';
}

export interface CrmSchedule {
	frequency: 'daily' | 'weekly';
	/** Index into {@link WEEKDAYS} — only for weekly schedules. */
	weekday?: number;
	/** 24h "HH:MM". */
	time: string;
}

export const WEEKDAYS = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday'
];

/** "8:00 PM" from a 24h "20:00". */
export function formatScheduleTime(time: string): string {
	const [hours, minutes] = time.split(':').map(Number);
	const period = hours >= 12 ? 'PM' : 'AM';
	return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/** "Every day at 8:00 PM" / "Every Monday at 9:00 AM". */
export function crmScheduleLabel(schedule: CrmSchedule): string {
	const cadence =
		schedule.frequency === 'daily' ? 'Every day' : `Every ${WEEKDAYS[schedule.weekday ?? 0]}`;
	return `${cadence} at ${formatScheduleTime(schedule.time)}`;
}

/**
 * A standing CRM enrichment rule. Scheduled ones run on their slot (every
 * day at 8pm…); automatic ones fire as soon as a contact matches the
 * criteria. Each run is a regular job in {@link db}.enrichments carrying
 * the automation's id, so history rows link back here.
 */
export interface CrmAutomation {
	id: string;
	trigger: CrmTrigger;
	name: string;
	criteria: CrmCriteriaGroup[];
	targets: EnrichmentTarget[];
	/** Only on scheduled automations. */
	schedule?: CrmSchedule;
	/** Paused automations keep their config but stop running. */
	active: boolean;
	createdBy: string;
	createdAt: string;
}

const SEED_CRM_AUTOMATIONS: CrmAutomation[] = [
	{
		id: 'crm-automation-stale-sqls',
		trigger: 'scheduled',
		name: 'Stale SQLs',
		criteria: [
			{
				id: 'crit-group-seed-sql',
				conditions: [
					{ id: 'crit-seed-sql', property: 'lifecycle-stage', operator: 'is', value: 'SQL' }
				]
			}
		],
		targets: ['mobileNumber', 'workEmail'],
		schedule: { frequency: 'daily', time: '20:00' },
		active: true,
		createdBy: CURRENT_USER,
		createdAt: daysAgo(9)
	},
	{
		id: 'crm-automation-new-mqls',
		trigger: 'automatic',
		name: 'New MQLs',
		criteria: [
			{
				id: 'crit-group-seed-mql',
				conditions: [
					{ id: 'crit-seed-mql', property: 'lifecycle-stage', operator: 'is', value: 'MQL' }
				]
			}
		],
		targets: ['workEmail'],
		active: true,
		createdBy: CURRENT_USER,
		createdAt: daysAgo(12)
	}
];

export function createCrmAutomation(
	input: Pick<CrmAutomation, 'trigger' | 'name' | 'criteria' | 'targets' | 'schedule'>
): CrmAutomation {
	crmDb.automations.push({
		id: uniqueId('crm-automation'),
		active: true,
		createdBy: CURRENT_USER,
		createdAt: new Date().toISOString(),
		...input
	});
	// Read back from the store so callers hold the reactive proxy.
	return crmDb.automations[crmDb.automations.length - 1];
}

export function deleteCrmAutomation(id: string) {
	const index = crmDb.automations.findIndex((automation) => automation.id === id);
	if (index >= 0) crmDb.automations.splice(index, 1);
}

/** One run of an automation, on whoever matches its criteria right now. */
export function runCrmAutomation(automation: CrmAutomation): EnrichmentJob {
	return startCrmCriteriaEnrichment(automation.criteria, automation.targets, {
		name: automation.name,
		automationId: automation.id,
		trigger: automation.trigger
	});
}

/**
 * The CRM enrichment flow: imports the CRM contacts matching the criteria
 * into the workspace as leads (reusing the lead when a record was imported
 * before) and enriches them there. The job is a regular contact enrichment,
 * so it opens in the Leads views ("All people" + job filter) — unlike
 * {@link startCrmEnrichmentJob}, which runs on the CRM mirror.
 */
export function startCrmCriteriaEnrichment(
	criteria: CrmCriteriaGroup[],
	targets: EnrichmentTarget[],
	extras?: Pick<EnrichmentJob, 'name' | 'automationId' | 'trigger'>
): EnrichmentJob {
	const leads = crmContactsMatching(criteria).map((mirror) => {
		const existing = db.contacts.find((lead) => lead.id === mirror.id);
		if (existing) return existing;
		// Fresh copy without CRM list/job memberships — those belong to the
		// mirror. Reading it back from the db keeps mutations reactive.
		db.contacts.push({ ...mirror, listIds: [], enrichmentIds: [] });
		return db.contacts[db.contacts.length - 1];
	});
	// No listId: the job's people open in the all-people view.
	return startJob('contact-info', leads, targets, 'HubSpot', undefined, {
		name: extras?.name ?? crmCriteriaSummary(criteria),
		...extras
	});
}

/**
 * The simple CRM variant treats every HubSpot run as a lead import — also
 * the mirror-style runs seeded for (or started from) the full variant.
 * Adopting one moves its members from the CRM mirror into the workspace as
 * leads and retypes the job to a regular contact enrichment, so its row
 * opens in the Leads views like runs from {@link startCrmCriteriaEnrichment}.
 */
export function adoptCrmJobsAsLeadImports() {
	for (const job of db.enrichments) {
		if (job.type !== 'crm') continue;
		for (const mirror of crmDb.contacts) {
			const membership = mirror.enrichmentIds.indexOf(job.id);
			if (membership === -1) continue;
			let lead = db.contacts.find((candidate) => candidate.id === mirror.id);
			if (!lead) {
				db.contacts.push({ ...mirror, listIds: [], enrichmentIds: [] });
				lead = db.contacts[db.contacts.length - 1];
			}
			if (!lead.enrichmentIds.includes(job.id)) lead.enrichmentIds.push(job.id);
			// Moved, not copied — the membership must count once.
			mirror.enrichmentIds.splice(membership, 1);
		}
		job.type = 'contact-info';
		// The HubSpot list isn't a leads list; without it the job opens in
		// the all-people view.
		job.listId = undefined;
	}
}

/** Minimal person input from the manual/CSV enrichment flow. */
export interface EnrichmentPersonInput {
	name: string;
	company?: string;
	jobTitle?: string;
	socialUrl?: string;
}

/** Saves a manually entered / CSV person as a lead (reusing name matches). */
export function saveEnrichmentLead(input: EnrichmentPersonInput): Contact {
	return saveLead({
		name: input.name,
		company: input.company ?? '',
		jobTitle: input.jobTitle ?? '',
		socialUrl: input.socialUrl ?? '',
		location: '',
		companyHeadcount: '',
		companyLocation: '',
		companyIndustry: '',
		companyFunding: ''
	});
}

const REVERSE_JOB_TITLES = [
	'Head of Sales',
	'Account Executive',
	'Marketing Manager',
	'Product Manager',
	'Founder',
	'VP of Engineering',
	'Customer Success Manager',
	'Business Development Rep'
];

/** Identity behind an email — "jane.doe@acme.com" → Jane Doe at Acme. */
export function personFromEmail(email: string): Pick<Contact, 'name' | 'company' | 'jobTitle'> {
	const [local = '', domain = ''] = email.trim().toLowerCase().split('@');
	const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
	const parts = local.split(/[._-]+/).filter((part) => part !== '' && !/^\d+$/.test(part));
	const name = (parts.length > 0 ? parts : [local]).map(capitalize).join(' ');
	const company = capitalize(domain.split('.')[0] ?? '');
	return {
		name,
		company,
		jobTitle: REVERSE_JOB_TITLES[hashString(email.trim().toLowerCase()) % REVERSE_JOB_TITLES.length]
	};
}

/**
 * Starts a reverse email lookup: each input email becomes (or reuses) a lead
 * whose identity is resolved from the address, with the email itself kept as
 * a given. Extra targets (phone, personal email) ride the same job.
 */
export function startReverseLookup(
	emails: string[],
	extras: EnrichmentTarget[],
	source: string,
	listId?: string
): EnrichmentJob {
	const contacts = emails.map((email) => {
		const trimmed = email.trim();
		let contact = db.contacts.find(
			(candidate) => candidate.workEmail.toLowerCase() === trimmed.toLowerCase()
		);
		if (!contact) {
			// The email is the only given — the identity behind it stays blank
			// (showing as enriching) until the lookup reaches this contact.
			contact = {
				name: '',
				company: '',
				jobTitle: '',
				id: uniqueId('contact'),
				socialUrl: '',
				mobileNumber: '',
				workEmail: trimmed,
				personalEmail: '',
				location: '',
				companyHeadcount: '',
				companyLocation: '',
				companyIndustry: '',
				companyFunding: '',
				listIds: [],
				enrichmentIds: []
			};
			db.contacts.push(contact);
		}
		return contact;
	});
	// The input email is always part of the targets: it is "found" by definition.
	const targets: EnrichmentTarget[] = ['workEmail', ...extras.filter((f) => f !== 'workEmail')];
	return startJob('reverse-lookup', contacts, targets, source, listId);
}

/**
 * Restarts a failed job in place, on the same contacts — no new job is
 * created. Bumping updatedAt moves it to the top of date-sorted lists.
 */
export function retryEnrichment(job: EnrichmentJob): EnrichmentJob {
	job.status = 'in-progress';
	job.progress = 0;
	job.completedAt = undefined;
	job.updatedAt = new Date().toISOString();
	simulateJobRun(job);
	return job;
}

/** Single-contact convenience over {@link startContactsEnrichment}. */
export function startContactEnrichment(
	contact: Contact,
	targets: EnrichmentTarget[],
	source: string,
	listId?: string
): EnrichmentJob {
	return startContactsEnrichment([contact], targets, source, listId);
}

/**
 * Starts an enrichment from the Search page: saves the people as leads
 * (reusing existing contacts), then runs a single job on all of them.
 */
export function startSearchBulkEnrichment(
	leads: LeadInput[],
	targets: EnrichmentTarget[],
	listId?: string
): EnrichmentJob {
	return startContactsEnrichment(leads.map(saveLead), targets, 'Search', listId);
}

/** Single-person convenience over {@link startSearchBulkEnrichment}. */
export function startSearchEnrichment(
	lead: LeadInput,
	targets: EnrichmentTarget[],
	listId?: string
): EnrichmentJob {
	return startSearchBulkEnrichment([lead], targets, listId);
}

const SIMULATION_TICK_MS = 300;
const ENRICH_MIN_MS = 10_000;
const ENRICH_MAX_MS = 30_000;

/**
 * Fakes the provider waterfall: every contact runs in parallel on its own
 * 10–30s clock, and its results land the moment it finishes. The job's
 * progress is the fraction of contacts done; it completes with the last one.
 */
function simulateJobRun(job: EnrichmentJob) {
	const contacts = contactsInEnrichment(job.id);
	const run: LiveRun = {
		finishAt: new Map(
			contacts.map((contact) => [
				contact.id,
				Date.now() + ENRICH_MIN_MS + Math.random() * (ENRICH_MAX_MS - ENRICH_MIN_MS)
			])
		),
		processed: new SvelteSet()
	};
	liveRuns.set(job.id, run);

	const interval = setInterval(() => {
		const now = Date.now();
		for (const contact of contacts) {
			if (run.processed.has(contact.id)) continue;
			if ((run.finishAt.get(contact.id) ?? 0) > now) continue;
			// Mark processed first — the outcome rolls (jobFoundField) treat
			// unprocessed contacts as "no result yet".
			run.processed.add(contact.id);
			applyJobOutcome(job, contact);
		}
		job.progress = contacts.length === 0 ? 1 : run.processed.size / contacts.length;
		if (run.processed.size < contacts.length) return;
		clearInterval(interval);
		liveRuns.delete(job.id);
		job.status = 'completed';
		job.completedAt = new Date().toISOString();
	}, SIMULATION_TICK_MS);
}

/**
 * Writes a finished job's outcomes into a contact, reusing the same
 * deterministic rolls the stats are computed from.
 */
function applyJobOutcome(job: EnrichmentJob, contact: Contact) {
	// A reverse lookup resolves the identity behind the input email first.
	if (job.type === 'reverse-lookup' && !contact.name && contact.workEmail) {
		Object.assign(contact, personFromEmail(contact.workEmail));
	}
	fillProfileBlanks(contact);
	for (const field of job.targets) {
		if (!jobFoundField(job, contact, field)) continue;
		if (field === 'mobileNumber') {
			if (!contact.mobileNumber) contact.mobileNumber = mobileNumberFor(contact);
		} else if (!contact[field]) {
			// Only fill blanks — a reverse lookup's input email is a given and
			// must survive the job's own "found" write.
			contact[field] = field === 'workEmail' ? workEmailFor(contact) : personalEmailFor(contact);
		}
	}
}

/**
 * Providers return the full B2B profile alongside the requested fields, so a
 * processed contact gets its blank profile columns filled — deterministic
 * per contact, and never overwriting anything the user already has.
 */
function fillProfileBlanks(contact: Contact) {
	const hash = hashString(contact.id);
	if (!contact.jobTitle) contact.jobTitle = JOB_TITLES[hash % JOB_TITLES.length];
	if (!contact.location) contact.location = CITIES[(hash >> 2) % CITIES.length];
	if (contact.name && !contact.socialUrl) {
		contact.socialUrl = `linkedin.com/in/${slugify(contact.name)}/`;
	}
	if (contact.company && !contact.companyIndustry) {
		Object.assign(contact, companyAttributes(contact.company));
	}
}

function mobileNumberFor(contact: Pick<Contact, 'name'>): string {
	const hash = hashString(`${contact.name}|phone`);
	return `(${201 + (hash % 700)}) 555-${String(1000 + (hash % 9000))}`;
}

export function deleteList(listId: string) {
	for (const lists of [db.lists, crmDb.lists]) {
		const index = lists.findIndex((list) => list.id === listId);
		if (index !== -1) lists.splice(index, 1);
	}
	// Only memberships go — records and their enrichment history are untouched.
	for (const member of [...db.contacts, ...db.companies, ...crmDb.contacts, ...crmDb.companies]) {
		const memberIndex = member.listIds.indexOf(listId);
		if (memberIndex !== -1) member.listIds.splice(memberIndex, 1);
	}
}

export function formatCount(count: number): string {
	if (count < 1000) return String(count);
	return `${(count / 1000).toFixed(count < 10000 ? 1 : 0).replace(/\.0$/, '')}k`;
}

/**
 * Absolute run timestamps — "Today, 9:20 AM", "Yesterday, 8:00 PM",
 * "Aug 3, 8:00 PM". What tells an automation's runs apart is when they
 * ran, so their rows are titled with this.
 */
export function runDateLabel(iso: string): string {
	const date = new Date(iso);
	const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
	const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
	const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);
	if (diffDays === 0) return `Today, ${time}`;
	if (diffDays === 1) return `Yesterday, ${time}`;
	const day = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
	const year = date.getFullYear() === new Date().getFullYear() ? '' : `, ${date.getFullYear()}`;
	return `${day}${year}, ${time}`;
}

/** "3m ago", "5h ago", "12d ago"… for job timestamps. */
export function relativeTime(iso: string): string {
	const minutes = (Date.now() - new Date(iso).getTime()) / 60_000;
	if (minutes < 60) return `${Math.max(1, Math.round(minutes))}m ago`;
	const hours = minutes / 60;
	if (hours < 24) return `${Math.round(hours)}h ago`;
	const days = hours / 24;
	if (days < 30) return `${Math.round(days)}d ago`;
	const months = days / 30;
	return `${Math.round(months)}mo ago`;
}

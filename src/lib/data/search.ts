/**
 * Static mock "search database" for the Search page — the FullEnrich 500M+
 * database users browse before saving or enriching anything. Separate from
 * the leads data: these records don't belong to the workspace, and Search
 * never exposes contact info (phones/emails show as locked columns).
 */

import {
	hashString,
	mulberry32,
	type CompanyLeadInput,
	type LeadInput
} from './contacts.svelte';

export type SearchTab = 'people' | 'companies';

export interface SearchCompany {
	id: string;
	name: string;
	domain: string;
	logoUrl: string;
	industry: string;
	headcount: string;
	type: 'Private' | 'Public';
	funding: string;
	headquarters: string;
	specialties: string[];
	/** '' when the company has no LinkedIn page. */
	socialUrl: string;
}

export type Seniority = 'Entry' | 'Senior' | 'Manager' | 'Director' | 'VP' | 'C-level';

export interface SearchPerson {
	id: string;
	name: string;
	jobTitle: string;
	seniority: Seniority;
	companyId: string;
	location: string;
	yearsInRole: number;
	yearsInCompany: number;
	university: string;
	changedJobsRecently: boolean;
	skills: string[];
	languages: string[];
	socialUrl: string;
}

/** Real companies so logos resolve via Google's favicon service. */
const COMPANY_SEEDS: Array<[name: string, domain: string, industry: string]> = [
	['Stripe', 'stripe.com', 'Fintech'],
	['Shopify', 'shopify.com', 'E-commerce'],
	['Notion', 'notion.so', 'SaaS'],
	['Figma', 'figma.com', 'SaaS'],
	['Slack', 'slack.com', 'SaaS'],
	['Zoom', 'zoom.us', 'SaaS'],
	['Atlassian', 'atlassian.com', 'SaaS'],
	['Dropbox', 'dropbox.com', 'SaaS'],
	['Airbnb', 'airbnb.com', 'Consumer'],
	['Uber', 'uber.com', 'Consumer'],
	['DoorDash', 'doordash.com', 'Consumer'],
	['Instacart', 'instacart.com', 'Consumer'],
	['Pinterest', 'pinterest.com', 'Consumer'],
	['Reddit', 'reddit.com', 'Consumer'],
	['Discord', 'discord.com', 'Consumer'],
	['Spotify', 'spotify.com', 'Consumer'],
	['Netflix', 'netflix.com', 'Consumer'],
	['Salesforce', 'salesforce.com', 'SaaS'],
	['HubSpot', 'hubspot.com', 'Martech'],
	['Zendesk', 'zendesk.com', 'SaaS'],
	['Intercom', 'intercom.com', 'Martech'],
	['Twilio', 'twilio.com', 'Developer Tools'],
	['Mailchimp', 'mailchimp.com', 'Martech'],
	['Klaviyo', 'klaviyo.com', 'Martech'],
	['Braze', 'braze.com', 'Martech'],
	['Amplitude', 'amplitude.com', 'Data & Analytics'],
	['Mixpanel', 'mixpanel.com', 'Data & Analytics'],
	['Datadog', 'datadoghq.com', 'Developer Tools'],
	['New Relic', 'newrelic.com', 'Developer Tools'],
	['PagerDuty', 'pagerduty.com', 'Developer Tools'],
	['Snowflake', 'snowflake.com', 'Data & Analytics'],
	['Databricks', 'databricks.com', 'Data & Analytics'],
	['MongoDB', 'mongodb.com', 'Developer Tools'],
	['Elastic', 'elastic.co', 'Developer Tools'],
	['Confluent', 'confluent.io', 'Data & Analytics'],
	['HashiCorp', 'hashicorp.com', 'Developer Tools'],
	['GitLab', 'gitlab.com', 'Developer Tools'],
	['GitHub', 'github.com', 'Developer Tools'],
	['Vercel', 'vercel.com', 'Developer Tools'],
	['Netlify', 'netlify.com', 'Developer Tools'],
	['Cloudflare', 'cloudflare.com', 'Cybersecurity'],
	['Fastly', 'fastly.com', 'Developer Tools'],
	['Okta', 'okta.com', 'Cybersecurity'],
	['1Password', '1password.com', 'Cybersecurity'],
	['CrowdStrike', 'crowdstrike.com', 'Cybersecurity'],
	['SentinelOne', 'sentinelone.com', 'Cybersecurity'],
	['Palo Alto Networks', 'paloaltonetworks.com', 'Cybersecurity'],
	['Zscaler', 'zscaler.com', 'Cybersecurity'],
	['Wiz', 'wiz.io', 'Cybersecurity'],
	['Snyk', 'snyk.io', 'Cybersecurity'],
	['Ramp', 'ramp.com', 'Fintech'],
	['Brex', 'brex.com', 'Fintech'],
	['Mercury', 'mercury.com', 'Fintech'],
	['Plaid', 'plaid.com', 'Fintech'],
	['Block', 'block.xyz', 'Fintech'],
	['PayPal', 'paypal.com', 'Fintech'],
	['Adyen', 'adyen.com', 'Fintech'],
	['Wise', 'wise.com', 'Fintech'],
	['Revolut', 'revolut.com', 'Fintech'],
	['Klarna', 'klarna.com', 'Fintech'],
	['Affirm', 'affirm.com', 'Fintech'],
	['Chime', 'chime.com', 'Fintech'],
	['Robinhood', 'robinhood.com', 'Fintech'],
	['Coinbase', 'coinbase.com', 'Fintech'],
	['Carta', 'carta.com', 'Fintech'],
	['Gusto', 'gusto.com', 'HR Tech'],
	['Rippling', 'rippling.com', 'HR Tech'],
	['Deel', 'deel.com', 'HR Tech'],
	['Remote', 'remote.com', 'HR Tech'],
	['Workday', 'workday.com', 'HR Tech'],
	['Personio', 'personio.com', 'HR Tech'],
	['ServiceNow', 'servicenow.com', 'SaaS'],
	['Asana', 'asana.com', 'SaaS'],
	['Monday.com', 'monday.com', 'SaaS'],
	['ClickUp', 'clickup.com', 'SaaS'],
	['Linear', 'linear.app', 'SaaS'],
	['Airtable', 'airtable.com', 'SaaS'],
	['Miro', 'miro.com', 'SaaS'],
	['Canva', 'canva.com', 'SaaS'],
	['Webflow', 'webflow.com', 'SaaS'],
	['Squarespace', 'squarespace.com', 'SaaS'],
	['Contentful', 'contentful.com', 'Developer Tools'],
	['Algolia', 'algolia.com', 'Developer Tools'],
	['Supabase', 'supabase.com', 'Developer Tools'],
	['OpenAI', 'openai.com', 'AI & Machine Learning'],
	['Anthropic', 'anthropic.com', 'AI & Machine Learning'],
	['Hugging Face', 'huggingface.co', 'AI & Machine Learning'],
	['Scale AI', 'scale.com', 'AI & Machine Learning'],
	['Mistral AI', 'mistral.ai', 'AI & Machine Learning'],
	['Dataiku', 'dataiku.com', 'AI & Machine Learning'],
	['Loom', 'loom.com', 'SaaS'],
	['Calendly', 'calendly.com', 'SaaS'],
	['Typeform', 'typeform.com', 'SaaS'],
	['DocuSign', 'docusign.com', 'SaaS'],
	['Gong', 'gong.io', 'Martech'],
	['Outreach', 'outreach.io', 'Martech'],
	['Apollo.io', 'apollo.io', 'Martech'],
	['ZoomInfo', 'zoominfo.com', 'Data & Analytics'],
	['Qonto', 'qonto.com', 'Fintech'],
	['Doctolib', 'doctolib.fr', 'Healthtech']
];

const HEADCOUNTS = ['11-50', '51-200', '201-500', '501-1000', '1001-5000', '5000+'];
const FUNDING = ['Bootstrapped', 'Seed', 'Series A', 'Series B', 'Series C', 'Public'];

const US_CITIES = ['San Francisco, CA', 'New York, NY', 'Austin, TX', 'Boston, MA', 'Seattle, WA'];
const WORLD_CITIES = [
	'Paris, France',
	'London, UK',
	'Berlin, Germany',
	'Amsterdam, Netherlands',
	'Toronto, Canada',
	'Dublin, Ireland',
	'Stockholm, Sweden',
	'Sydney, Australia'
];
const HEADQUARTERS = [...US_CITIES, ...WORLD_CITIES];
const US_HEADQUARTERS = new Set(US_CITIES);

const SPECIALTIES = [
	'AI',
	'Automation',
	'Analytics',
	'Collaboration',
	'Payments',
	'Security',
	'Sales',
	'Marketing',
	'Infrastructure',
	'Compliance'
];

function slugify(name: string): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

function buildCompanies(): SearchCompany[] {
	return COMPANY_SEEDS.map(([name, domain, industry]) => {
		const hash = hashString(name);
		const specialties = [
			SPECIALTIES[hash % SPECIALTIES.length],
			SPECIALTIES[(hash >> 4) % SPECIALTIES.length]
		];
		const funding = FUNDING[(hash >> 2) % FUNDING.length];
		return {
			id: `search-company-${slugify(name)}`,
			name,
			domain,
			logoUrl: `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
			industry,
			headcount: HEADCOUNTS[hash % HEADCOUNTS.length],
			// Keep type coherent with the funding stage.
			type: funding === 'Public' ? 'Public' : 'Private',
			funding,
			headquarters: HEADQUARTERS[(hash >> 3) % HEADQUARTERS.length],
			specialties: [...new Set(specialties)],
			socialUrl: hash % 6 === 0 ? '' : `linkedin.com/company/${slugify(name)}/`
		};
	});
}

const FIRST_NAMES = [
	'Emma',
	'Liam',
	'Olivia',
	'Noah',
	'Ava',
	'Lucas',
	'Mia',
	'Ethan',
	'Chloe',
	'Leo',
	'Camille',
	'Hugo',
	'Sofia',
	'Arthur',
	'Alice',
	'Jules',
	'Anna',
	'Marcus',
	'Elena',
	'Victor',
	'Sarah',
	'Adam',
	'Julia',
	'Nathan',
	'Clara',
	'Felix',
	'Nina',
	'Oscar',
	'Zoe',
	'Max'
];

const LAST_NAMES = [
	'Martin',
	'Bernard',
	'Dubois',
	'Laurent',
	'Garcia',
	'Rodriguez',
	'Smith',
	'Johnson',
	'Brown',
	'Miller',
	'Davis',
	'Wilson',
	'Anderson',
	'Taylor',
	'Thomas',
	'Moore',
	'Jackson',
	'White',
	'Harris',
	'Lewis',
	'Clark',
	'Walker',
	'Hall',
	'Young',
	'King',
	'Wright',
	'Scott',
	'Baker',
	'Nguyen',
	'Kim'
];

/** Titles paired with their seniority so the seniority filter stays coherent. */
const TITLES: Array<[title: string, seniority: Seniority]> = [
	['Sales Development Rep', 'Entry'],
	['Account Executive', 'Entry'],
	['Senior Account Executive', 'Senior'],
	['Sales Manager', 'Manager'],
	['Head of Sales', 'Director'],
	['VP of Sales', 'VP'],
	['Chief Revenue Officer', 'C-level'],
	['Growth Marketer', 'Entry'],
	['Content Manager', 'Manager'],
	['Head of Marketing', 'Director'],
	['Chief Marketing Officer', 'C-level'],
	['Software Engineer', 'Entry'],
	['Senior Software Engineer', 'Senior'],
	['Engineering Manager', 'Manager'],
	['VP of Engineering', 'VP'],
	['Chief Technology Officer', 'C-level'],
	['Product Manager', 'Manager'],
	['Senior Product Manager', 'Senior'],
	['Head of Product', 'Director'],
	['Data Analyst', 'Entry'],
	['Customer Success Manager', 'Manager'],
	['Head of Customer Success', 'Director'],
	['Operations Manager', 'Manager'],
	['Finance Manager', 'Manager'],
	['Chief Executive Officer', 'C-level'],
	['Recruiter', 'Entry'],
	['Head of People', 'Director']
];

const LOCATIONS = [
	'San Francisco, CA',
	'San Francisco, CA',
	'New York, NY',
	'Austin, TX',
	'Boston, MA',
	'Seattle, WA',
	'Paris, France',
	'London, UK',
	'Berlin, Germany',
	'Amsterdam, Netherlands',
	'Toronto, Canada',
	'Dublin, Ireland'
];

const UNIVERSITIES = [
	'Stanford University',
	'UC Berkeley',
	'MIT',
	'Harvard University',
	'HEC Paris',
	'Oxford University',
	'Columbia University',
	'NYU',
	'Sciences Po',
	'ESSEC'
];

const SKILLS = [
	'Negotiation',
	'Prospecting',
	'SEO',
	'Copywriting',
	'SQL',
	'Python',
	'Public speaking',
	'Team management',
	'Forecasting',
	'Partnerships'
];

const EXTRA_LANGUAGES = ['French', 'Spanish', 'German', 'Italian', 'Dutch', 'Portuguese'];

function buildPeople(companies: SearchCompany[]): SearchPerson[] {
	const random = mulberry32(20260728);
	const people: SearchPerson[] = [];
	const usedNames = new Set<string>();

	for (let i = 0; i < 200; i++) {
		let name: string;
		do {
			name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
		} while (usedNames.has(name));
		usedNames.add(name);

		const [jobTitle, seniority] = TITLES[Math.floor(random() * TITLES.length)];
		const yearsInRole = Math.floor(random() * 8);
		const languages = ['English'];
		if (random() < 0.45) {
			languages.push(EXTRA_LANGUAGES[Math.floor(random() * EXTRA_LANGUAGES.length)]);
		}
		const skills = [
			...new Set([
				SKILLS[Math.floor(random() * SKILLS.length)],
				SKILLS[Math.floor(random() * SKILLS.length)],
				SKILLS[Math.floor(random() * SKILLS.length)]
			])
		];

		people.push({
			id: `search-person-${i}`,
			name,
			jobTitle,
			seniority,
			companyId: companies[Math.floor(random() * companies.length)].id,
			location: LOCATIONS[Math.floor(random() * LOCATIONS.length)],
			yearsInRole,
			yearsInCompany: yearsInRole + Math.floor(random() * 5),
			university: UNIVERSITIES[Math.floor(random() * UNIVERSITIES.length)],
			changedJobsRecently: random() < 0.25,
			skills,
			languages,
			socialUrl: random() < 0.85 ? `linkedin.com/in/${slugify(name)}/` : ''
		});
	}

	return people;
}

export const searchCompanies: SearchCompany[] = buildCompanies();
export const searchPeople: SearchPerson[] = buildPeople(searchCompanies);

const companyById = new Map(searchCompanies.map((company) => [company.id, company]));

export function searchCompanyOf(person: SearchPerson): SearchCompany {
	return companyById.get(person.companyId)!;
}

/** Maps a search person to the shape leads are saved as. */
export function leadInputFor(person: SearchPerson): LeadInput {
	const company = searchCompanyOf(person);
	return {
		searchPersonId: person.id,
		name: person.name,
		company: company.name,
		socialUrl: person.socialUrl,
		location: person.location,
		jobTitle: person.jobTitle,
		companyHeadcount: company.headcount,
		companyLocation: company.headquarters,
		companyIndustry: company.industry,
		companyFunding: company.funding
	};
}

/** Maps a search company to the shape workspace companies are saved as. */
export function companyLeadInputFor(company: SearchCompany): CompanyLeadInput {
	return {
		searchCompanyId: company.id,
		name: company.name,
		website: company.domain,
		socialUrl: company.socialUrl,
		headcount: company.headcount,
		location: company.headquarters,
		industry: company.industry,
		funding: company.funding
	};
}

// --- Mock filters ---------------------------------------------------------
// Each filter is a ghost button in the sidebar. Clicking it toggles a canned
// value (there is no filter editor); active filters combine with AND.

export interface SearchFilter {
	id: string;
	label: string;
	icon: string;
	/** Company filters apply to a person through their company. */
	group: 'people' | 'company';
	/** The canned value shown on the active button. */
	value: string;
	matchesPerson?: (person: SearchPerson) => boolean;
	matchesCompany: (company: SearchCompany) => boolean;
}

const TARGET_COMPANIES = new Set([
	'Stripe',
	'Shopify',
	'Notion',
	'Figma',
	'Datadog',
	'Ramp',
	'Deel',
	'Linear',
	'Vercel',
	'OpenAI',
	'Anthropic',
	'Qonto'
]);

const alwaysTrue = () => true;

export const SEARCH_FILTERS: SearchFilter[] = [
	{
		id: 'job-title',
		label: 'Job title',
		icon: 'badge',
		group: 'people',
		value: 'Sales roles',
		matchesPerson: (person) => /sales|account executive|revenue/i.test(person.jobTitle),
		matchesCompany: alwaysTrue
	},
	{
		id: 'seniority',
		label: 'Seniority',
		icon: 'leaderboard',
		group: 'people',
		value: 'Director & above',
		matchesPerson: (person) => ['Director', 'VP', 'C-level'].includes(person.seniority),
		matchesCompany: alwaysTrue
	},
	{
		id: 'location',
		label: 'Location',
		icon: 'location_on',
		group: 'people',
		value: 'San Francisco',
		matchesPerson: (person) => person.location.startsWith('San Francisco'),
		matchesCompany: alwaysTrue
	},
	{
		id: 'years-in-role',
		label: 'Years in current role',
		icon: 'schedule',
		group: 'people',
		value: '3+ years',
		matchesPerson: (person) => person.yearsInRole >= 3,
		matchesCompany: alwaysTrue
	},
	{
		id: 'years-in-company',
		label: 'Years in current company',
		icon: 'schedule',
		group: 'people',
		value: '5+ years',
		matchesPerson: (person) => person.yearsInCompany >= 5,
		matchesCompany: alwaysTrue
	},
	{
		id: 'university',
		label: 'University',
		icon: 'school',
		group: 'people',
		value: 'Stanford University',
		matchesPerson: (person) => person.university === 'Stanford University',
		matchesCompany: alwaysTrue
	},
	{
		id: 'changed-jobs',
		label: 'Changed jobs',
		icon: 'work_history',
		group: 'people',
		value: 'Last 12 months',
		matchesPerson: (person) => person.changedJobsRecently,
		matchesCompany: alwaysTrue
	},
	{
		id: 'name',
		label: 'Name',
		icon: 'person',
		group: 'people',
		value: 'Starts with "A"',
		matchesPerson: (person) => person.name.startsWith('A'),
		matchesCompany: alwaysTrue
	},
	{
		id: 'skills',
		label: 'Skills',
		icon: 'psychology',
		group: 'people',
		value: 'Negotiation',
		matchesPerson: (person) => person.skills.includes('Negotiation'),
		matchesCompany: alwaysTrue
	},
	{
		id: 'languages',
		label: 'Languages',
		icon: 'translate',
		group: 'people',
		value: 'Speaks French',
		matchesPerson: (person) => person.languages.includes('French'),
		matchesCompany: alwaysTrue
	},
	{
		id: 'company',
		label: 'Company',
		icon: 'domain',
		group: 'company',
		value: 'Stripe, Notion & 10 more',
		matchesCompany: (company) => TARGET_COMPANIES.has(company.name)
	},
	{
		id: 'network-url',
		label: 'Professional Network URL',
		icon: 'link',
		group: 'company',
		value: 'Has LinkedIn page',
		matchesCompany: (company) => company.socialUrl !== ''
	},
	{
		id: 'headcount',
		label: 'Headcount',
		icon: 'group',
		group: 'company',
		value: '51–200 employees',
		matchesCompany: (company) => company.headcount === '51-200'
	},
	{
		id: 'industry',
		label: 'Industry',
		icon: 'factory',
		group: 'company',
		value: 'SaaS',
		matchesCompany: (company) => company.industry === 'SaaS'
	},
	{
		id: 'type',
		label: 'Type',
		icon: 'category',
		group: 'company',
		value: 'Private',
		matchesCompany: (company) => company.type === 'Private'
	},
	{
		id: 'headquarters',
		label: 'Headquarters',
		icon: 'location_city',
		group: 'company',
		value: 'United States',
		matchesCompany: (company) => US_HEADQUARTERS.has(company.headquarters)
	},
	{
		id: 'specialties',
		label: 'Specialties',
		icon: 'auto_awesome',
		group: 'company',
		value: 'AI',
		matchesCompany: (company) => company.specialties.includes('AI')
	}
];

/**
 * Turns a free-text AI search prompt into filter ids. Keyword matches first;
 * if nothing lands, fall back to the demo set behind the placeholder
 * ("Head of Sales in San Francisco…") so Enter always starts a search.
 */
export function filtersForAiQuery(query: string): string[] {
	const q = query.toLowerCase();
	const ids: string[] = [];

	if (/sales|account executive|\bae\b|revenue|\bsdr\b|\bbdr\b/.test(q)) ids.push('job-title');
	if (/director|\bvp\b|head of|c-level|\bceo\b|\bcto\b|\bcfo\b|chief/.test(q)) {
		ids.push('seniority');
	}
	if (/san francisco|\bsf\b|bay area/.test(q)) ids.push('location');
	if (/stanford/.test(q)) ids.push('university');
	if (/french/.test(q)) ids.push('languages');
	if (/negotiat/.test(q)) ids.push('skills');
	if (/saas/.test(q)) ids.push('industry');
	if (/ai\b|artificial intelligence/.test(q)) ids.push('specialties');
	if (/private/.test(q)) ids.push('type');
	if (/united states|\busa\b|\bu\.s\./.test(q)) ids.push('headquarters');
	if (/changed jobs|job change|new role/.test(q)) ids.push('changed-jobs');

	if (ids.length === 0) return ['job-title', 'seniority', 'location'];
	return [...new Set(ids)];
}

export function filterPeople(activeIds: ReadonlySet<string>): SearchPerson[] {
	const active = SEARCH_FILTERS.filter((filter) => activeIds.has(filter.id));
	return searchPeople.filter((person) =>
		active.every(
			(filter) =>
				(filter.matchesPerson?.(person) ?? true) && filter.matchesCompany(searchCompanyOf(person))
		)
	);
}

export function filterCompanies(activeIds: ReadonlySet<string>): SearchCompany[] {
	const active = SEARCH_FILTERS.filter(
		(filter) => filter.group === 'company' && activeIds.has(filter.id)
	);
	return searchCompanies.filter((company) =>
		active.every((filter) => filter.matchesCompany(company))
	);
}

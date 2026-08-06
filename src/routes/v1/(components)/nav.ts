import type { Pathname } from '$app/types';

export const BASE_PATH = '/v1';

export interface NavItem {
	label: string;
	href: Pathname;
	/** Material Icons Round ligature name, used by the sidebar design. */
	icon: string;
	description: string;
	/** Chip background behind the icon — integration tabs show their logo on it. */
	chip?: string;
}

export const NAV_ITEMS: NavItem[] = [
	{
		label: 'Search',
		href: `${BASE_PATH}/search`,
		icon: 'search',
		description: 'Find your ideal customers across a 500M+ people and companies database.'
	},
	{
		label: 'Lists',
		href: `${BASE_PATH}/leads`,
		icon: 'format_list_bulleted',
		description: "All the people and companies you've saved or enriched."
	},
	{
		label: 'Enrichments',
		href: `${BASE_PATH}/enrichments`,
		icon: 'auto_awesome',
		description: 'Enrich people with verified mobile numbers, emails and complete B2B profile.'
	},
	{
		label: 'API & Integrations',
		href: `${BASE_PATH}/integrations`,
		icon: 'extension',
		description: 'Get the best emails and phone numbers of prospects, straight into your tools.'
	}
];

/**
 * Tabs for the workspace's connected integrations — one per connection,
 * rendered after a divider at the end of the main nav.
 */
export const INTEGRATION_NAV_ITEMS: NavItem[] = [
	{
		label: 'CRM',
		href: `${BASE_PATH}/crm`,
		icon: 'custom-hubspot',
		// Same chip as HubSpot-sourced jobs in the enrichments history.
		chip: 'bg-orange-100',
		description:
			'Refresh stale records in your CRM with verified numbers, emails and B2B profile data.'
	}
];

export const NAV_SECTIONS = [
	{
		label: 'Search',
		items: [
			{
				label: 'People',
				href: `${BASE_PATH}/search/people`,
				icon: 'person'
			},
			{
				label: 'Companies',
				href: `${BASE_PATH}/search/companies`,
				icon: 'domain'
			}
		]
	},
	{
		label: 'Leads',
		items: [
			{
				label: 'All contacts',
				href: `${BASE_PATH}/leads`,
				icon: 'person'
			},
			{
				label: 'Lists',
				href: `${BASE_PATH}/leads`,
				icon: 'folder'
			}
		]
	},
	{
		label: 'Enrich',
		items: [
			{
				label: 'Phon',
				href: `${BASE_PATH}/leads`,
				icon: 'person'
			},
			{
				label: 'Lists',
				href: `${BASE_PATH}/leads`,
				icon: 'folder'
			}
		]
	}
];

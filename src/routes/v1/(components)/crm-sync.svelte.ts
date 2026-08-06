/**
 * The HubSpot connection's sync state — prototype-only, switchable from the
 * command palette (Cmd+K) to demo the CRM tab's status indicator.
 */

import { crmDb } from '$lib/data/contacts.svelte';

export type CrmSyncStatus = 'synced' | 'syncing' | 'error';

export const CRM_SYNC_STATUSES: Array<{ id: CrmSyncStatus; label: string }> = [
	{ id: 'synced', label: 'Synced' },
	{ id: 'syncing', label: 'Syncing' },
	{ id: 'error', label: 'Sync error' }
];

export const crmSync = $state({ status: 'synced' as CrmSyncStatus });

/** How each state renders — the tab's dot and the tooltip footer's copy. */
export function crmSyncMeta(status: CrmSyncStatus): {
	label: string;
	dot: string;
	detail: string;
	timestamp: string;
} {
	switch (status) {
		case 'synced':
			return {
				label: 'Synced',
				dot: 'bg-green-500',
				detail: `${crmDb.contacts.length} contacts and ${crmDb.companies.length} accounts up to date.`,
				timestamp: 'Last synced 12 minutes ago'
			};
		case 'syncing':
			return {
				label: 'Syncing…',
				dot: 'animate-pulse bg-purple-500',
				detail: 'Importing contacts and accounts from HubSpot.',
				timestamp: 'Started 2 minutes ago'
			};
		case 'error':
			return {
				label: 'Sync failed',
				dot: 'bg-red-500',
				detail: 'HubSpot token expired — reconnect to resume syncing.',
				timestamp: 'Last synced 3 hours ago'
			};
	}
}

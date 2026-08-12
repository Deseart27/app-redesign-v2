import {
	emailStatus,
	fieldAttempted,
	fieldPending,
	phoneStatus,
	type Contact,
	type EnrichmentTarget
} from '$lib/data/contacts.svelte';

export type FilterOperator =
	| 'is'
	| 'is-not'
	| 'contains'
	| 'not-contains'
	| 'empty'
	| 'not-empty'
	| 'status-is'
	| 'status-is-not';

export interface ColumnFilter {
	id: string;
	/** Column key the filter reads on each row. */
	key: string;
	operator: FilterOperator;
	value: string;
}

/** Columns whose values come from enrichment and carry a status. */
export const ENRICHABLE_KEYS: ReadonlySet<string> = new Set([
	'mobileNumber',
	'workEmail',
	'personalEmail'
]);

const TEXT_OPERATORS: Array<{ value: FilterOperator; label: string }> = [
	{ value: 'is', label: 'is exactly' },
	{ value: 'is-not', label: 'is not' },
	{ value: 'contains', label: 'contains' },
	{ value: 'not-contains', label: 'does not contain' },
	{ value: 'empty', label: 'is empty' },
	{ value: 'not-empty', label: 'is not empty' }
];

const STATUS_OPERATORS: Array<{ value: FilterOperator; label: string }> = [
	{ value: 'status-is', label: 'status is' },
	{ value: 'status-is-not', label: 'status is not' }
];

/** Status operators come first on enrichable columns — they're the point. */
export function operatorsFor(key: string): Array<{ value: FilterOperator; label: string }> {
	return ENRICHABLE_KEYS.has(key) ? [...STATUS_OPERATORS, ...TEXT_OPERATORS] : TEXT_OPERATORS;
}

export function isStatusOperator(operator: FilterOperator): boolean {
	return operator === 'status-is' || operator === 'status-is-not';
}

export function operatorLabel(operator: FilterOperator): string {
	return (
		[...STATUS_OPERATORS, ...TEXT_OPERATORS].find((candidate) => candidate.value === operator)
			?.label ?? operator
	);
}

export function operatorNeedsValue(operator: FilterOperator): boolean {
	return operator !== 'empty' && operator !== 'not-empty';
}

export interface StatusOption {
	value: string;
	label: string;
	icon: string;
	iconClass: string;
}

const EMAIL_STATUS_OPTIONS: StatusOption[] = [
	{ value: 'valid', label: 'Valid', icon: 'verified_user', iconClass: 'text-green-500' },
	{ value: 'catch-all', label: 'Catch-all', icon: 'help', iconClass: 'text-yellow-500' },
	{ value: 'invalid', label: 'Invalid', icon: 'cancel', iconClass: 'text-red-400' },
	{ value: 'in-progress', label: 'In progress', icon: 'refresh', iconClass: 'text-primary' },
	{ value: 'not-found', label: 'Not found', icon: 'block', iconClass: 'text-fe-grey-400' },
	{ value: 'not-enriched', label: 'Not enriched', icon: 'auto_awesome', iconClass: 'text-fe-grey-400' }
];

const PHONE_STATUS_OPTIONS: StatusOption[] = [
	{ value: 'mobile', label: 'Mobile', icon: 'verified_user', iconClass: 'text-green-500' },
	{ value: 'landline', label: 'Landline', icon: 'warning', iconClass: 'text-yellow-500' },
	{ value: 'in-progress', label: 'In progress', icon: 'refresh', iconClass: 'text-primary' },
	{ value: 'not-found', label: 'Not found', icon: 'block', iconClass: 'text-fe-grey-400' },
	{ value: 'not-enriched', label: 'Not enriched', icon: 'auto_awesome', iconClass: 'text-fe-grey-400' }
];

export function statusOptionsFor(key: string): StatusOption[] {
	return key === 'mobileNumber' ? PHONE_STATUS_OPTIONS : EMAIL_STATUS_OPTIONS;
}

let nextFilterId = 0;

export function newFilter(key: string): ColumnFilter {
	return { id: `filter-${nextFilterId++}`, key, operator: 'contains', value: '' };
}

/**
 * Filters that actually apply — a filter whose operator needs a value stays
 * inactive until the user types or picks one, so the table doesn't blank
 * while editing.
 */
export function activeFilters(filters: ColumnFilter[]): ColumnFilter[] {
	return filters.filter(
		(filter) => !operatorNeedsValue(filter.operator) || filter.value.trim() !== ''
	);
}

/**
 * A contact's enrichment status for a field, matching what the cell shows:
 * "in progress" while a job works on it, the primary value's status once
 * done, "not found" after a miss, and "not enriched" when no job has
 * processed the field yet.
 */
function fieldStatusOf(contact: Contact, field: EnrichmentTarget): string {
	if (fieldPending(contact, field)) return 'in-progress';
	if (!fieldAttempted(contact, field)) return 'not-enriched';
	if (!contact[field]) return 'not-found';
	return field === 'mobileNumber' ? phoneStatus(contact)! : emailStatus(contact, field)!;
}

function matches(cell: string, filter: ColumnFilter): boolean {
	const haystack = cell.trim().toLowerCase();
	const needle = filter.value.trim().toLowerCase();
	switch (filter.operator) {
		case 'is':
			return haystack === needle;
		case 'is-not':
			return haystack !== needle;
		case 'contains':
			return haystack.includes(needle);
		case 'not-contains':
			return !haystack.includes(needle);
		case 'empty':
			return haystack === '';
		case 'not-empty':
			return haystack !== '';
		default:
			return true;
	}
}

/** True when the row passes every active filter (AND semantics). */
export function matchesFilters(row: object, filters: ColumnFilter[]): boolean {
	return activeFilters(filters).every((filter) => {
		if (isStatusOperator(filter.operator)) {
			// Status operators only ever target enrichable contact columns.
			const status = fieldStatusOf(row as Contact, filter.key as EnrichmentTarget);
			return filter.operator === 'status-is' ? status === filter.value : status !== filter.value;
		}
		const fields = row as Record<string, string | undefined>;
		return matches(fields[filter.key] ?? '', filter);
	});
}

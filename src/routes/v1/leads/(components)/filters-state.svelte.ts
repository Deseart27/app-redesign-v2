import type { ColumnFilter } from './filters';

/**
 * Column filters shared across all leads views, so they survive navigating
 * between lists and toggling enrichment jobs. One set per entity type since
 * people and companies have different columns. Session only — never persisted.
 */
export const filtersUi = $state({
	people: [] as ColumnFilter[],
	company: [] as ColumnFilter[]
});

/** The CRM section's own set — its columns filter CRM contacts, not leads. */
export const crmFiltersUi = $state({
	people: [] as ColumnFilter[],
	company: [] as ColumnFilter[]
});

import type { ColumnFilter } from './filters';

/**
 * Column filters for the leads views. They survive toggling enrichment jobs
 * (same view, different job filter) but are cleared by the section layouts
 * when the scope changes — another list, or All people/companies. One set per
 * entity type since people and companies have different columns. Session
 * only — never persisted.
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

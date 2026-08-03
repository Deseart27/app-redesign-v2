/**
 * Shared config for enrichment Source filter menus (enrichments home and the
 * leads timeline sidebar) — hands-on inputs first, then API & integrations.
 */

export interface SourceGroup {
	label?: string;
	options: Array<{ value: string; label: string }>;
}

export const SOURCE_GROUPS: SourceGroup[] = [
	{
		options: [
			{ value: 'Manual', label: 'Manual' },
			{ value: 'CSV upload', label: 'CSV/XLSX' },
			{ value: 'Search', label: 'Search' }
		]
	},
	{
		label: 'API & integrations',
		options: [
			{ value: 'API', label: 'API' },
			{ value: 'MCP', label: 'MCP' },
			{ value: 'Zapier', label: 'Zapier' },
			{ value: 'Make', label: 'Make' },
			{ value: 'n8n', label: 'n8n' },
			{ value: 'HubSpot', label: 'HubSpot' }
		]
	}
];

const SOURCE_LABELS: ReadonlyMap<string, string> = new Map(
	SOURCE_GROUPS.flatMap((group) =>
		group.options.map((option) => [option.value, option.label] as const)
	)
);

/** Display label for a source value, e.g. "CSV upload" → "CSV/XLSX". */
export function sourceLabel(value: string): string {
	return SOURCE_LABELS.get(value) ?? value;
}

/**
 * The sections narrowed to sources actually present on jobs — sources
 * missing from the config land under API & integrations, and empty
 * sections are dropped.
 */
export function sourceGroupsFor(sources: Iterable<string>): SourceGroup[] {
	const present = new Set(sources);
	const groups = SOURCE_GROUPS.map((group) => ({
		label: group.label,
		options: group.options.filter((option) => present.has(option.value))
	}));
	const unknown = [...present].filter((source) => !SOURCE_LABELS.has(source));
	groups.at(-1)?.options.push(...unknown.map((value) => ({ value, label: value })));
	return groups.filter((group) => group.options.length > 0);
}

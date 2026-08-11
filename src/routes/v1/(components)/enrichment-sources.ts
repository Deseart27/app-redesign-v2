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

/** Leading icon chip per job source — where the enriched people came from. */
export const SOURCE_META: Record<string, { icon: string; chip: string }> = {
	Manual: { icon: 'edit', chip: 'bg-pink-100 text-pink-500' },
	'CSV upload': { icon: 'upload_file', chip: 'bg-green-100 text-green-600' },
	Search: { icon: 'search', chip: 'bg-blue-100 text-blue-500' },
	API: { icon: 'code', chip: 'bg-fe-grey-100 text-fe-grey-700' },
	Zapier: { icon: 'custom-zapier', chip: 'bg-orange-100' },
	Make: { icon: 'custom-make', chip: 'bg-purple-100' },
	n8n: { icon: 'custom-n8n', chip: 'bg-pink-100' },
	MCP: { icon: 'custom-mcp', chip: 'bg-fe-grey-100' },
	HubSpot: { icon: 'custom-hubspot', chip: 'bg-orange-100' }
};

export function sourceMeta(source: string): { icon: string; chip: string } {
	return SOURCE_META[source] ?? SOURCE_META.Manual;
}

/**
 * The source's chip when the job came in through API & integrations —
 * integration jobs lead with their tool's logo instead of a list icon.
 * Hands-on sources (Manual, CSV, Search) return null.
 */
export function integrationMeta(source: string): { icon: string; chip: string } | null {
	const integration = SOURCE_GROUPS.at(-1)?.options.some((option) => option.value === source);
	return integration ? sourceMeta(source) : null;
}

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

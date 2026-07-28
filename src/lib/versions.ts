/**
 * Version discovery for the home page. Each version of the prototype lives
 * under `src/routes/v<n>/` and describes itself in a `version.ts` manifest;
 * new versions show up on the home page automatically.
 */

export type VersionStatus = 'in-progress' | 'ready' | 'archived';

export interface VersionInfo {
	/** Display name on the home page, e.g. "Version 1". */
	title: string;
	/** One-liner describing what this iteration explores. */
	description: string;
	/** Shown as a badge on the home page. */
	status: VersionStatus;
}

export interface Version extends VersionInfo {
	/** Route folder name, e.g. "v1". */
	slug: string;
	/** Landing URL — the version's root, which redirects to its default page. */
	href: string;
}

const manifests = import.meta.glob<{ version: VersionInfo }>('/src/routes/v*/version.ts', {
	eager: true
});

/** Every version found under `src/routes/`, newest first. */
export const versions: Version[] = Object.entries(manifests)
	.map(([path, module]) => {
		const slug = /\/(v\d+)\//.exec(path)![1];
		return { slug, href: `/${slug}`, ...module.version };
	})
	.sort((a, b) => Number(b.slug.slice(1)) - Number(a.slug.slice(1)));

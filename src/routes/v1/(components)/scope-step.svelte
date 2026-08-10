<script lang="ts" module>
	/** What a bulk action runs on when nothing is checked in the table. */
	export type BulkScope = 'page' | 'view';
</script>

<script lang="ts">
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';

	let {
		pageCount,
		viewCount,
		viewLabel = 'All in view',
		onChoose
	}: {
		/** Rows on the current table page. */
		pageCount: number;
		/** Rows in the whole view (all results / all after filters). */
		viewCount: number;
		/** Label of the whole-view option, e.g. "All in search". */
		viewLabel?: string;
		onChoose: (scope: BulkScope) => void;
	} = $props();
</script>

<DropdownMenu.Label>Continue with</DropdownMenu.Label>
<DropdownMenu.Item closeOnSelect={false} onclick={() => onChoose('page')}>
	All in page
	<span class="ml-auto text-xs text-fe-grey-600 tabular-nums">{pageCount}</span>
</DropdownMenu.Item>
<DropdownMenu.Item closeOnSelect={false} onclick={() => onChoose('view')}>
	{viewLabel}
	<span class="ml-auto text-xs text-fe-grey-600 tabular-nums">{viewCount}</span>
</DropdownMenu.Item>

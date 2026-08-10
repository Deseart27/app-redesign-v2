<script lang="ts" module>
	export interface TableRow {
		id: string;
		name: string;
	}

	export interface TableColumn {
		key: string;
		label: string;
		icon: string;
		enrichChip?: string;
	}

	/** Rendering states of an enrichable cell — 'default' is a plain editable value. */
	export type CellState =
		| { kind: 'default' }
		| { kind: 'pending' }
		| { kind: 'find' }
		| { kind: 'not-found' }
		| { kind: 'values'; values: FieldValue[] };

	// "Don't ask again" for edit confirmations. Module-level so it holds
	// across tables and navigation, but resets with the session — never persisted.
	let skipConfirm = $state(false);
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { page } from '$app/state';
	import * as AlertDialog from '$lib/components/ui/alert-dialog';
	import Button from '$lib/components/ui/button/button.svelte';
	import Checkbox from '$lib/components/ui/checkbox/checkbox.svelte';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import Icon from '$lib/components/ui/icon/icon.svelte';
	import * as Sheet from '$lib/components/ui/sheet';
	import Spinner from '$lib/components/ui/spinner/spinner.svelte';
	import * as Tooltip from '$lib/components/ui/tooltip';
	import type { Company, Contact, FieldValue, ListType } from '$lib/data/contacts.svelte';
	import { cn } from '$lib/utils';
	import CrmPushDialog from './crm-push-dialog.svelte';
	import EditableCell from './editable-cell.svelte';
	import ListMembershipMenu from './list-membership-menu.svelte';
	import { getSurface } from './surface';
	import FieldValues from '../../(components)/field-values.svelte';

	let {
		rows,
		columns,
		entitySingular = 'person',
		entityPlural = 'people',
		listType = 'people',
		emptyIcon = 'person_search',
		filtered = false,
		onClearFilters,
		selected = new SvelteSet<string>(),
		pageIds = $bindable([]),
		cellState,
		cellLogo,
		findCell,
		pageHeader,
		pageSubheader
	}: {
		rows: TableRow[];
		columns: TableColumn[];
		entitySingular?: string;
		entityPlural?: string;
		/** Which lists the per-row "Add to list" action offers. */
		listType?: ListType;
		emptyIcon?: string;
		/** True when active filters are narrowing the rows — an empty result
		 * then reads "no matches" instead of "nothing here". */
		filtered?: boolean;
		/** Clears every filter feeding this table (column filters, job filter…). */
		onClearFilters?: () => void;
		/** Checked row ids — pass your own set to drive bulk actions from outside. */
		selected?: SvelteSet<string>;
		/** Ids of the rows on the current page, kept in sync for "All in page" scopes. */
		pageIds?: string[];
		/** Per-cell enrichment state — omit for tables without enrichable columns. */
		cellState?: (row: TableRow, key: string) => CellState;
		/** Logo URL shown before a cell's value (e.g. company logos). */
		cellLogo?: (row: TableRow, key: string) => string | undefined;
		/** Rendered in 'find' cells (the enrich button + dropdown). */
		findCell?: Snippet<[TableRow, string]>;
		/** Page-scroll design: the page's title/actions row, rendered inside
		 * the table's scroll container so the whole view scrolls as one. It
		 * scrolls away with the page, then slides back in pinned once the
		 * column header row reaches the top. */
		pageHeader?: Snippet;
		/** Rendered between the page header and the grid (status banner,
		 * stats cards…) — scrolls away with the page. */
		pageSubheader?: Snippet;
	} = $props();

	// Column keys address arbitrary string fields on the row objects.
	const surface = getSurface();

	function fields(row: TableRow): Record<string, string> {
		return row as unknown as Record<string, string>;
	}

	function cellValue(row: TableRow, key: string): string {
		return fields(row)[key];
	}

	function setCellValue(row: TableRow, key: string, value: string) {
		fields(row)[key] = value;
	}

	// 88px checkbox + row actions column, 220px data columns, trailing
	// "Add column" filler.
	const GRID_TEMPLATE = $derived(`88px repeat(${columns.length}, 220px) minmax(130px, 1fr)`);
	const MIN_WIDTH = $derived(88 + columns.length * 220 + 130);
	const ROWS_PER_PAGE_OPTIONS = [25, 50, 100];

	let rowsPerPage = $state(25);
	let pageIndex = $state(0);

	const pageCount = $derived(Math.max(1, Math.ceil(rows.length / rowsPerPage)));
	const currentPage = $derived(Math.min(pageIndex, pageCount - 1));
	const pageRows = $derived(rows.slice(currentPage * rowsPerPage, (currentPage + 1) * rowsPerPage));

	$effect(() => {
		pageIds = pageRows.map((row) => row.id);
	});

	const allSelected = $derived(
		pageRows.length > 0 && pageRows.every((row) => selected.has(row.id))
	);
	const someSelected = $derived(pageRows.some((row) => selected.has(row.id)));

	// Window of up to 5 page buttons centered on the current page.
	const pageNumbers = $derived.by(() => {
		const windowSize = Math.min(5, pageCount);
		const start = Math.max(0, Math.min(currentPage - 2, pageCount - windowSize));
		return Array.from({ length: windowSize }, (_, i) => start + i);
	});

	// Shadow on the sticky name column once content scrolls behind it. A
	// full-height gradient strip (instead of a box-shadow, which fades at the
	// top/bottom of each cell) so it reads as one continuous line across rows.
	let scrolledX = $state(false);
	// The pinned column-settings button hides at the right edge, where it
	// would otherwise cover the "Add column" header cell.
	let scrolledToEnd = $state(false);

	// --- Page-scroll design -------------------------------------------------
	// With a pageHeader the scroller owns the whole view: header and subheader
	// scroll away with the content, and the column header row pins one
	// header-height (56px) below the top instead of at it.
	const pageScroll = $derived(pageHeader !== undefined);
	// The header and subheader span the scrollport, not the (wider) grid —
	// pinned on the X axis via sticky left-0 + an explicit width.
	let scrollerWidth = $state(0);
	let subheaderHeight = $state(0);
	let scrollTop = $state(0);
	// The column header row reaches its pinned spot exactly when the
	// subheader has fully scrolled past — leaving just the header-height gap
	// above it. That's the trigger for the header to slide back in.
	const headerPinned = $derived(pageScroll && scrollTop >= subheaderHeight);
	const headerStickyTop = $derived(pageScroll ? 'top-14' : 'top-0');

	function updateScrollState(node: HTMLElement) {
		scrolledX = node.scrollLeft > 0;
		scrolledToEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
		scrollTop = node.scrollTop;
	}

	// The component survives navigating between lists — snap the scroll back
	// to the top (instantly, no smooth scrolling) so each list opens at its
	// header instead of inheriting the previous list's position.
	let scroller = $state<HTMLElement | null>(null);
	$effect(() => {
		void page.url.pathname;
		if (scroller) {
			scroller.scrollTo(0, 0);
			updateScrollState(scroller);
		}
	});
	// Note: no `relative` here — the cells are `sticky` (also a containing
	// block), and tailwind-merge would drop `sticky` in favor of `relative`.
	const STICKY_SHADOW =
		'after:pointer-events-none after:absolute after:inset-y-0 after:left-full after:w-2 after:bg-linear-to-r after:from-black/4 after:to-transparent after:opacity-0 after:transition-opacity';

	// Edit confirmation dialog.
	let dontAskAgain = $state(false);

	type PendingEdit = {
		row: TableRow;
		key: string;
		label: string;
		oldValue: string;
		newValue: string;
	};
	let pendingEdit = $state<PendingEdit | null>(null);

	function requestEdit(row: TableRow, column: TableColumn, newValue: string) {
		if (skipConfirm) {
			setCellValue(row, column.key, newValue);
			return;
		}
		dontAskAgain = false;
		pendingEdit = {
			row,
			key: column.key,
			label: column.label,
			oldValue: cellValue(row, column.key),
			newValue
		};
	}

	function confirmEdit() {
		if (pendingEdit) setCellValue(pendingEdit.row, pendingEdit.key, pendingEdit.newValue);
		if (dontAskAgain) skipConfirm = true;
		pendingEdit = null;
	}

	function toggleAll() {
		if (allSelected) {
			for (const row of pageRows) selected.delete(row.id);
		} else {
			for (const row of pageRows) selected.add(row.id);
		}
	}

	function toggleRow(id: string, checked: boolean) {
		if (checked) selected.add(id);
		else selected.delete(id);
	}

	function goToPage(index: number) {
		pageIndex = Math.max(0, Math.min(index, pageCount - 1));
	}

	// --- Row actions (revealed on row hover, in the checkbox cell) ---------
	// Keeps the action strip visible while its "More" menu is open, even
	// once the pointer leaves the row.
	let actionsMenuRowId = $state<string | null>(null);
	let crmRow = $state<TableRow | null>(null);
	let detailsRow = $state<TableRow | null>(null);

	function setRowsPerPage(value: number) {
		rowsPerPage = value;
		pageIndex = 0;
	}
</script>

<div class="relative flex min-h-0 flex-1 flex-col">
	<div
		class="min-h-0 flex-1 overflow-auto"
		bind:this={scroller}
		bind:clientWidth={scrollerWidth}
		onscroll={(event) => updateScrollState(event.currentTarget)}
		{@attach (node) => {
			// Initial state, plus tables that fit without scrolling or get
			// resized past their end.
			const observer = new ResizeObserver(() => updateScrollState(node));
			observer.observe(node);
			return () => observer.disconnect();
		}}
	>
		{#if pageHeader}
			<!-- Sticky one header-height *above* the scrollport: the header
			     scrolls away naturally, stays parked out of sight, then
			     `headerPinned` slides it back down into the gap left above the
			     pinned column header row. -->
			<div
				class={cn(
					'sticky -top-14 left-0 z-40 bg-white transition-transform duration-300 ease-in-out',
					'after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-border after:opacity-0 after:transition-opacity',
					headerPinned && 'translate-y-14 after:opacity-100'
				)}
				style:width={scrollerWidth > 0 ? `${scrollerWidth}px` : '100%'}
			>
				{@render pageHeader()}
			</div>
		{/if}
		{#if pageSubheader}
			<div
				class="sticky left-0"
				style:width={scrollerWidth > 0 ? `${scrollerWidth}px` : '100%'}
				bind:clientHeight={subheaderHeight}
			>
				{@render pageSubheader()}
			</div>
		{/if}
		<div
			class="grid"
			style:grid-template-columns={GRID_TEMPLATE}
			style:min-width={`${MIN_WIDTH}px`}
		>
			<!-- Header row -->
			<div
				class={cn(
					'sticky left-0 z-30 flex h-10 items-center border-r border-b border-border bg-fe-grey-50 pl-3',
					headerStickyTop
				)}
			>
				<Checkbox
					class="size-3.5 bg-white"
					checked={allSelected}
					indeterminate={someSelected && !allSelected}
					onCheckedChange={toggleAll}
					aria-label={`Select all ${entityPlural} on this page`}
				/>
			</div>
			{#each columns as column (column.key)}
				<div
					class={cn(
						'sticky z-20 flex h-10 items-center gap-1.5 border-r border-b border-border bg-fe-grey-50 px-3',
						headerStickyTop,
						column.key === 'name' && ['left-22 z-30', STICKY_SHADOW],
						column.key === 'name' && scrolledX && 'after:opacity-100'
					)}
				>
					{#if column.enrichChip}
						<span
							class={`flex size-5 shrink-0 items-center justify-center rounded-[4px] ${column.enrichChip}`}
						>
							<Icon name={column.icon} class="text-[14px]" />
						</span>
						<span class="min-w-0 flex-1 truncate text-sm text-fe-grey-700">{column.label}</span>
						<Button
							variant="outline"
							size="icon-xs"
							class="size-7"
							aria-label={`Enrich ${column.label.toLowerCase()}`}
						>
							<Icon name="auto_awesome" class="text-base text-fe-grey-600" />
						</Button>
					{:else}
						<Icon name={column.icon} class="text-base text-fe-grey-700 opacity-50" />
						<span class="truncate text-sm text-fe-grey-700">{column.label}</span>
					{/if}
				</div>
			{/each}
			<div
				class={cn(
					'sticky z-20 flex h-10 items-center border-b border-border bg-white p-1',
					headerStickyTop
				)}
			>
				<Button variant="ghost" size="sm" class="px-2">
					<Icon name="edit" class="text-base text-fe-grey-600" />
					Edit columns
				</Button>
			</div>

			<!-- Data rows -->
			{#each pageRows as row (row.id)}
				<div class="group/row contents">
					<div
						class="sticky left-0 z-10 flex h-10 items-center border-r border-b border-border bg-white pr-1 pl-3 group-hover/row:bg-fe-grey-50"
					>
						<Checkbox
							class="size-3.5"
							checked={selected.has(row.id)}
							onCheckedChange={(checked) => toggleRow(row.id, checked === true)}
							aria-label={`Select ${row.name}`}
						/>
						<div
							class={cn(
								'ml-auto flex items-center gap-0.5 opacity-0 transition-opacity',
								'pointer-events-none group-hover/row:pointer-events-auto group-hover/row:opacity-100 focus-within:pointer-events-auto focus-within:opacity-100',
								actionsMenuRowId === row.id && 'pointer-events-auto opacity-100'
							)}
						>
							<DropdownMenu.Root
								open={actionsMenuRowId === row.id}
								onOpenChange={(open) => (actionsMenuRowId = open ? row.id : null)}
							>
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props: tooltipProps })}
											<DropdownMenu.Trigger {...tooltipProps}>
												{#snippet child({ props })}
													<Button
														variant="ghost"
														size="icon-xs"
														class="size-6"
														aria-label={`Actions for ${row.name}`}
														{...props}
													>
														<Icon name="more_horiz" class="text-base text-fe-grey-600" />
													</Button>
												{/snippet}
											</DropdownMenu.Trigger>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content side="top">Actions</Tooltip.Content>
								</Tooltip.Root>
								<DropdownMenu.Content align="start" class="w-56">
									<DropdownMenu.Sub>
										<DropdownMenu.SubTrigger>
											<Icon name="create_new_folder" class="text-fe-grey-600" />
											{surface.labels.addToList}
										</DropdownMenu.SubTrigger>
										<DropdownMenu.SubContent class="w-64">
											<ListMembershipMenu
												type={listType}
												members={[row as unknown as Contact | Company]}
												onCreated={() => (actionsMenuRowId = null)}
											/>
										</DropdownMenu.SubContent>
									</DropdownMenu.Sub>
									{#if surface.canPushToCrm}
										<DropdownMenu.Item onclick={() => (crmRow = row)}>
											<Icon name="custom-hubspot" />
											Push to HubSpot
										</DropdownMenu.Item>
									{/if}
								</DropdownMenu.Content>
							</DropdownMenu.Root>
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											variant="ghost"
											size="icon-xs"
											class="size-6"
											aria-label={`Open ${row.name} details`}
											onclick={() => (detailsRow = row)}
										>
											<Icon name="open_in_full" class="text-sm text-fe-grey-600" />
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content side="top">Open details</Tooltip.Content>
							</Tooltip.Root>
						</div>
					</div>
					{#each columns as column (column.key)}
						{@const state = cellState?.(row, column.key) ?? { kind: 'default' }}
						{#snippet cellDisplay()}
							{#if state.kind === 'values'}
								<FieldValues values={state.values} />
							{:else}
								<span class="flex min-w-0 items-center gap-1.5">
									<Icon name="block" class="shrink-0 text-[14px] text-fe-grey-400" />
									<span class="truncate text-sm text-fe-grey-500">Not found</span>
								</span>
							{/if}
						{/snippet}
						{#if state.kind === 'pending'}
							<div
								class={cn(
									'flex h-10 items-center gap-1.5 border-r border-b border-border bg-white px-3 group-hover/row:bg-fe-grey-50',
									column.key === 'name' && ['sticky left-22 z-10', STICKY_SHADOW],
									column.key === 'name' && scrolledX && 'after:opacity-100'
								)}
							>
								<Spinner class="size-3.5 shrink-0 text-primary" />
								<span class="truncate text-sm text-fe-grey-600">Enriching…</span>
							</div>
						{:else if state.kind === 'find'}
							<div
								class={cn(
									'flex h-10 min-w-0 items-center border-r border-b border-border bg-white px-3 group-hover/row:bg-fe-grey-50',
									column.key === 'name' && ['sticky left-22 z-10', STICKY_SHADOW],
									column.key === 'name' && scrolledX && 'after:opacity-100'
								)}
							>
								{@render findCell?.(row, column.key)}
							</div>
						{:else}
							<EditableCell
								value={cellValue(row, column.key)}
								label={column.label}
								logo={cellLogo?.(row, column.key)}
								oncommit={(newValue) => requestEdit(row, column, newValue)}
								display={state.kind === 'values' || state.kind === 'not-found'
									? cellDisplay
									: undefined}
								class={cn(
									'bg-white group-hover/row:bg-fe-grey-50',
									column.key === 'name' && ['sticky left-22 z-10', STICKY_SHADOW],
									column.key === 'name' && scrolledX && 'after:opacity-100'
								)}
							/>
						{/if}
					{/each}
					<div class="h-10 border-b border-border bg-white group-hover/row:bg-fe-grey-50"></div>
				</div>
			{/each}
		</div>

		{#if rows.length === 0}
			{#if filtered}
				<div class="flex flex-col items-center gap-1 py-16 text-center">
					<p class="text-sm font-medium text-fe-grey-900">
						No {entityPlural} match your filters
					</p>
					<p class="text-sm font-light text-fe-grey-600">Adjust or clear the filters to see more.</p>
					{#if onClearFilters}
						<Button variant="outline" size="xs" class="mt-2" onclick={onClearFilters}>
							<Icon name="filter_list_off" class="text-[16px] opacity-60" />
							Clear filters
						</Button>
					{/if}
				</div>
			{:else}
				<div class="flex flex-col items-center gap-1 py-16 text-center">
					<p class="text-sm font-medium text-fe-grey-900">No {entityPlural} yet</p>
					<p class="text-sm font-light text-fe-grey-600">
						Add {entityPlural} to see them in this table.
					</p>
				</div>
			{/if}
		{/if}
	</div>

	{#if headerPinned}
		<!-- Clips whatever scrolls above the pinned column header row (rows,
		     the stats tail) while the page header is still sliding in — the
		     header (z-40) then covers this strip. -->
		<div
			class="pointer-events-none absolute inset-x-0 top-0 z-30 h-14 border-b border-border bg-white"
		></div>
	{/if}

	<!-- Column settings, pinned over the header's right edge. Hidden at the
	     end of the horizontal scroll so the "Add column" cell stays usable.
	     In page-scroll mode it follows the column header row until that row
	     pins 56px below the top. -->
	<div
		class={cn(
			'absolute top-0 right-0 z-30 flex h-10 items-center justify-center border-b border-l border-border bg-background px-1 transition-opacity',
			scrolledToEnd && 'pointer-events-none opacity-0'
		)}
		style:top={pageScroll ? `${Math.max(56, 56 + subheaderHeight - scrollTop)}px` : undefined}
	>
		<Button variant="ghost" size="icon-sm" aria-label="Column settings">
			<Icon name="view_column" class="text-base text-fe-grey-600" />
		</Button>
	</div>

	<!-- Footer -->
	<footer class="flex shrink-0 items-center justify-between border-t border-border p-3">
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon-sm"
				disabled={currentPage === 0}
				aria-label="Previous page"
				onclick={() => goToPage(currentPage - 1)}
			>
				<Icon name="arrow_back" class="text-[16px] text-fe-grey-800" />
			</Button>
			{#each pageNumbers as pageNumber (pageNumber)}
				<Button
					variant={pageNumber === currentPage ? 'outline' : 'ghost'}
					size="icon-sm"
					class="font-medium"
					onclick={() => goToPage(pageNumber)}
				>
					{pageNumber + 1}
				</Button>
			{/each}
			<Button
				variant="ghost"
				size="icon-sm"
				disabled={currentPage >= pageCount - 1}
				aria-label="Next page"
				onclick={() => goToPage(currentPage + 1)}
			>
				<Icon name="arrow_forward" class="text-[16px] text-fe-grey-800" />
			</Button>
		</div>

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button variant="outline" size="sm" class="pr-1.5 font-medium" {...props}>
						Rows per page
						<span class="font-medium text-fe-grey-600">{rowsPerPage}</span>
						<Icon name="expand_more" class="text-[16px] text-fe-grey-800" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="min-w-24">
				{#each ROWS_PER_PAGE_OPTIONS as option (option)}
					<DropdownMenu.Item onclick={() => setRowsPerPage(option)}>
						{option}
						{#if option === rowsPerPage}
							<Icon name="check" class="ml-auto text-fe-grey-600" />
						{/if}
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</footer>
</div>

<!-- Edit confirmation -->
<AlertDialog.Root
	open={pendingEdit !== null}
	onOpenChange={(open) => {
		if (!open) pendingEdit = null;
	}}
>
	<AlertDialog.Content size="sm">
		<AlertDialog.Header class="w-full items-start! justify-start! text-start!">
			<AlertDialog.Title class="w-full items-start! justify-start! text-start!">
				Update {entitySingular}?
			</AlertDialog.Title>
			<AlertDialog.Description class="w-full items-start! justify-start! text-start!">
				You're about to change the <span class="font-medium text-foreground"
					>{pendingEdit?.label}</span
				>
				field for
				<span class="font-medium text-foreground">{pendingEdit?.row.name}</span>. This will update
				the {entitySingular} for everyone in your workspace.
				{#if pendingEdit}
					<div class="mt-4 flex items-center gap-1">
						<span class="rounded-sm bg-red-100 px-1 py-px text-red-500">
							{pendingEdit.oldValue || '(empty)'}
						</span>
						<Icon name="arrow_forward" class="text-[16px] text-fe-grey-500" />
						<span class="rounded-sm bg-green-100 px-1 py-px text-green-500">
							{pendingEdit.newValue || '(empty)'}
						</span>
					</div>
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<div class="flex items-center gap-2">
			<Checkbox id="dont-ask-edit-confirm" bind:checked={dontAskAgain} />
			<label for="dont-ask-edit-confirm" class="text-sm text-fe-grey-700 select-none">
				Don't ask me again
			</label>
		</div>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action onclick={confirmEdit}>Update</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Push to CRM — the bulk dialog with a single record. -->
<CrmPushDialog
	records={crmRow ? [crmRow as unknown as Contact | Company] : []}
	type={listType}
	onClose={() => (crmRow = null)}
/>

<!-- Details panel — empty shell for now. -->
<Sheet.Root
	open={detailsRow !== null}
	onOpenChange={(open) => {
		if (!open) detailsRow = null;
	}}
>
	<Sheet.Content class="sm:max-w-md">
		<Sheet.Header>
			<Sheet.Title>{detailsRow?.name}</Sheet.Title>
			<Sheet.Description>
				{entitySingular.charAt(0).toUpperCase() + entitySingular.slice(1)} details coming soon.
			</Sheet.Description>
		</Sheet.Header>
	</Sheet.Content>
</Sheet.Root>

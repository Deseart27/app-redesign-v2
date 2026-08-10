<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '$lib/utils';

	let {
		value,
		label,
		class: className,
		oncommit,
		display,
		logo
	}: {
		value: string;
		label: string;
		class?: string;
		/** Called with the new value when the edit is committed (blur/Enter with a change). */
		oncommit: (newValue: string) => void;
		/** Custom view-mode content (e.g. a status badge) — editing stays on the raw value. */
		display?: Snippet;
		/** Company logo shown before the value in view mode. */
		logo?: string;
	} = $props();

	let editing = $state(false);

	function commit(input: HTMLInputElement) {
		const next = input.value;
		editing = false;
		if (next !== value) oncommit(next);
	}
</script>

<div class={cn('h-10 border-r border-b border-border', className)}>
	{#if editing}
		<input
			{value}
			type="text"
			aria-label={label}
			class="h-full w-full bg-white px-3 text-sm font-medium text-fe-grey-900 ring-2 ring-ring outline-none ring-inset"
			{@attach (node: HTMLInputElement) => {
				node.focus();
				node.select();
			}}
			onblur={(event) => commit(event.currentTarget)}
			onkeydown={(event) => {
				if (event.key === 'Enter') event.currentTarget.blur();
				if (event.key === 'Escape') {
					// Reset before teardown so the blur handler sees no change.
					event.currentTarget.value = value;
					editing = false;
				}
			}}
		/>
	{:else}
		<div
			role="button"
			tabindex="0"
			aria-label={`${label} — double-click to edit`}
			title={display ? undefined : value}
			class="flex h-full w-full cursor-default items-center gap-1.5 px-3 outline-none"
			ondblclick={() => (editing = true)}
			onkeydown={(event) => {
				if (event.key === 'Enter') editing = true;
			}}
		>
			{#if display}
				{@render display()}
			{:else}
				{#if logo && value}
					<img src={logo} alt="" class="size-4 shrink-0 rounded-xs" />
				{/if}
				<span class="truncate text-sm font-medium text-fe-grey-900">{value}</span>
			{/if}
		</div>
	{/if}
</div>

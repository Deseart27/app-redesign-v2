<script module lang="ts">
	import { defineMeta } from '@storybook/addon-svelte-csf';
	import { Calendar } from '$lib/components/ui/calendar/index.js';
	import { getLocalTimeZone, today, type CalendarDate } from '@internationalized/date';

	const { Story } = defineMeta({
		title: 'UI/Calendar',
		tags: ['autodocs']
	});
</script>

<script lang="ts">
	let value = $state<CalendarDate | undefined>(today(getLocalTimeZone()));
	let dropdownValue = $state<CalendarDate | undefined>(today(getLocalTimeZone()));
</script>

<Story name="Default">
	{#snippet template()}
		<Calendar type="single" bind:value class="rounded-md border shadow-sm" />
	{/snippet}
</Story>

<Story name="Month And Year Dropdown">
	{#snippet template()}
		<Calendar
			type="single"
			bind:value={dropdownValue}
			captionLayout="dropdown"
			class="rounded-md border shadow-sm"
		/>
	{/snippet}
</Story>
